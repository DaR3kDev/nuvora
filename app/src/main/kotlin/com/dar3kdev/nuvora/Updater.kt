package com.dar3kdev.nuvora

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import androidx.core.content.FileProvider
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.dar3kdev.nuvora.data.Release
import com.dar3kdev.nuvora.data.Releases
import com.dar3kdev.nuvora.data.isNewer
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.notices.Channel
import com.dar3kdev.nuvora.notices.Face
import com.dar3kdev.nuvora.notices.Notice
import com.dar3kdev.nuvora.platform.saved
import java.io.File
import java.io.IOException
import java.time.LocalTime
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable

/** The one to try is another app: installing what is published would leave both, and update none. */
const val CAN_UPDATE = BuildConfig.APPLICATION_ID == "com.dar3kdev.nuvora"

private const val HOUR = 3_600_000L
private const val APK_TYPE = "application/vnd.android.package-archive"
private const val WATCH = "look-for-update"
private const val TAG = "update"

data class UpdateState(
    /** The one to install, if there is any newer than this app. */
    val release: Release? = null,
    val checking: Boolean = false,
    /** When GitHub last answered. */
    val checkedAt: Long? = null,
    /** How much has arrived, from 0 to 100, while it does. */
    val percent: Int? = null,
    val error: String? = null,
    /** The version that the person left for later. Until the app opens again. */
    val postponed: String? = null,
)

/** The last version that was announced, and when. */
@Serializable
data class Announced(val version: String, val at: Long)

/** Once a day until it is installed, and right away if there is an even newer one. Never at night. */
fun shouldAnnounce(version: String, last: Announced?, now: Long, hour: Int): Boolean =
    hour in 8..20 && (last?.version != version || now - last.at >= 20 * HOUR)

/**
 * Whether the file is that version of this app. Android compares the signature only with the app that
 * has the same name: another one would be installed as new.
 */
internal fun isUpdate(context: Context, file: File, version: String): Boolean {
    val found = context.packageManager.getPackageArchiveInfo(file.path, 0) ?: return false
    return found.packageName == context.packageName && found.versionName == version
}

/** Looks for newer versions and installs them. It goes on if the screen is left. */
class Updater(private val app: NuvoraApp) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val releases = Releases()
    private var download: Job? = null
    private val announced = app.saved<Announced?>("update-announced", null)

    // In the private storage of the app, which Android empties when it needs space.
    private val folder = File(app.cacheDir, "update")
    private fun fileOf(release: Release) = File(folder, "Nuvora-${release.version}.apk")

    private val mutable = MutableStateFlow(UpdateState())
    val state = mutable.asStateFlow()

    /** By itself, once in a while; when the person asks, always. */
    fun check(asked: Boolean = false) {
        val now = state.value
        if (!CAN_UPDATE || now.checking || now.percent != null) return
        val last = now.checkedAt
        if (!asked && last != null && SystemClock.elapsedRealtime() - last < 6 * HOUR) return
        mutable.update { it.copy(checking = true, error = null) }
        scope.launch {
            try {
                val latest = releases.latest()
                val release = latest.takeIf { isNewer(it.version, BuildConfig.VERSION_NAME) }
                // Once it is installed, its file only takes up space.
                if (release == null) {
                    folder.deleteRecursively()
                    app.notifier.hide(TAG)
                }
                mutable.update { it.copy(release = release, checkedAt = SystemClock.elapsedRealtime(), checking = false) }
            } catch (_: IOException) {
                val error = "No se pudo buscar una versión nueva. Revisa tu red e inténtalo de nuevo."
                mutable.update { it.copy(error = error, checking = false) }
            }
        }
    }

    /** Downloads it, if it is not on the phone yet, and leaves the person in the installer of Android. */
    fun install() {
        val release = state.value.release ?: return
        if (state.value.percent != null) return
        val file = fileOf(release)
        val start = if (file.length() == release.size) null else 0
        mutable.update { it.copy(error = null, percent = start) }
        download = scope.launch {
            try {
                if (file.length() != release.size) {
                    folder.deleteRecursively()
                    releases.download(release, file) { percent ->
                        // It is told many times a second.
                        if (state.value.percent != percent) scope.launch {
                            if (download?.isActive == true) mutable.update { it.copy(percent = percent) }
                        }
                    }
                }
                val isGood = withContext(Dispatchers.IO) { isUpdate(app, file, release.version) }
                mutable.update { it.copy(percent = null) }
                if (isGood) open(file)
                else {
                    withContext(Dispatchers.IO) { folder.deleteRecursively() }
                    mutable.update { it.copy(error = "El archivo descargado no es esa versión de Nuvora. No se instaló.") }
                }
            } catch (_: IOException) {
                val error = "La descarga se cortó. Revisa tu red y el espacio libre, e inténtalo de nuevo."
                mutable.update { it.copy(percent = null, error = error) }
            } catch (_: ActivityNotFoundException) {
                mutable.update { it.copy(error = "Tu teléfono no pudo abrir el instalador. Inténtalo de nuevo.") }
            }
        }
    }

    /**
     * Android asks the person, and only accepts a new version of an app with its same signature. It
     * may read this file and nothing else of Nuvora.
     */
    private fun open(file: File) {
        val address = FileProvider.getUriForFile(app, "${BuildConfig.APPLICATION_ID}.files", file)
        app.startActivity(
            Intent(Intent.ACTION_VIEW).setDataAndType(address, APK_TYPE)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK),
        )
    }

    fun cancel() {
        download?.cancel()
        mutable.update { it.copy(percent = null) }
    }

    fun postpone() {
        mutable.update { it.copy(postponed = it.release?.version) }
    }

    /** Looks for versions with the app closed, or stops doing it. Android chooses a good moment. */
    fun watch(on: Boolean) {
        if (!CAN_UPDATE) return
        val works = WorkManager.getInstance(app)
        if (!on) {
            works.cancelUniqueWork(WATCH)
            return
        }
        val work = PeriodicWorkRequestBuilder<UpdateWork>(6, TimeUnit.HOURS)
            .setConstraints(Constraints(NetworkType.CONNECTED))
            .build()
        works.enqueueUniquePeriodicWork(WATCH, ExistingPeriodicWorkPolicy.KEEP, work)
    }

    @Throws(IOException::class)
    suspend fun announce() {
        if (!app.notifier.isAllowed) return
        val version = releases.latest().version
        val now = System.currentTimeMillis()
        if (!isNewer(version, BuildConfig.VERSION_NAME)) return
        if (!shouldAnnounce(version, announced.now.value, now, LocalTime.now().hour)) return
        val notice = Notice(
            "Ya salió Nuvora $version", "Toca para ver qué trae e instalarla. Tus datos se quedan como están.",
            Face.Party, Place(screen = Screen.Update), tag = TAG,
        )
        app.notifier.show(notice, Channel.Updates)
        announced.set(Announced(version, now))
    }
}

class UpdateWork(context: Context, parameters: WorkerParameters) : CoroutineWorker(context, parameters) {
    override suspend fun doWork(): Result = try {
        (applicationContext as NuvoraApp).updater.announce()
        Result.success()
    } catch (_: IOException) {
        Result.retry()
    }
}
