package com.dar3kdev.nuvora.notices

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import com.dar3kdev.nuvora.NuvoraApp
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.data.PhoneFiles
import com.dar3kdev.nuvora.navigation.openingLater
import java.io.File
import java.io.IOException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

enum class Channel(val id: String, val label: String) {
    Reminders("reminders", "Recordatorios"),
    Updates("updates", "Versiones nuevas"),
}

private const val FILE = "waiting.json"

/** One that could not be told in time, because the phone was off, is only worth telling for a while. */
private const val LATE = 12 * 3_600_000L
private const val COLOR = 0xFF6538CF.toInt()

/** Tells things on the phone, now or later. */
class Notifier(private val context: Context) {
    private val manager = context.getSystemService(NotificationManager::class.java)
    private val alarms = context.getSystemService(AlarmManager::class.java)
    private val files = PhoneFiles(File(context.filesDir, "nuvora-notices"))
    private val changing = Mutex()

    init {
        // Android only asks for the permission of an app that has where to put its notices.
        manager.createNotificationChannels(
            Channel.entries.map {
                NotificationChannel(it.id, it.label, NotificationManager.IMPORTANCE_DEFAULT)
                    .apply { lockscreenVisibility = Notification.VISIBILITY_PRIVATE }
            },
        )
    }

    val isAllowed: Boolean get() = manager.areNotificationsEnabled()

    fun show(notice: Notice, channel: Channel = Channel.Reminders) {
        if (!isAllowed) return
        val shown = Notification.Builder(context, channel.id)
            .setSmallIcon(R.drawable.ic_notice)
            .setLargeIcon(Icon.createWithResource(context, notice.face.image))
            .setColor(COLOR)
            .setContentTitle(notice.title)
            .setContentText(notice.body)
            .setStyle(Notification.BigTextStyle().bigText(notice.body))
            .setContentIntent(context.openingLater(notice.place))
            .setAutoCancel(true)
            .build()
        manager.notify(notice.tag, 0, shown)
    }

    fun hide(tag: String) = manager.cancel(tag, 0)

    /** Replaces the ones that were waiting. They have to come in order. */
    suspend fun schedule(notices: List<Notice>) = complete {
        if (notices != waiting()) {
            save(notices)
            wakeUp(notices)
        }
    }

    /** To the end and one at a time: a saved notice without its alarm would never be told. */
    private suspend fun complete(action: () -> Unit) =
        withContext(NonCancellable + Dispatchers.IO) { changing.withLock { action() } }

    fun waiting(): List<Notice> = try {
        files.read(FILE)?.let { Json.decodeFromString<List<Notice>>(it) }.orEmpty()
    } catch (_: IllegalArgumentException) {
        // Of another version. They are planned again when the app opens.
        emptyList()
    }

    /** Tells the ones whose time came and waits for the next. */
    suspend fun tellDue(now: Long = System.currentTimeMillis()) = complete {
        val (due, next) = waiting().partition { it.at <= now }
        due.filter { it.at > now - LATE }.forEach(::show)
        save(next)
        wakeUp(next)
    }

    private fun save(notices: List<Notice>) = try {
        if (notices.isEmpty()) files.clear() else files.write(FILE, Json.encodeToString(notices))
    } catch (_: IOException) {
        // Without space there are no notices. The app works the same.
    }

    /** Only for the next one. Not to the second: that would need another permission and more battery. */
    private fun wakeUp(notices: List<Notice>) {
        val alarm = PendingIntent.getBroadcast(
            context, 0, Intent(context, NoticeReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val next = notices.firstOrNull()
        if (next == null) alarms.cancel(alarm) else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, alarm)
    }
}

/** The time of a notice, or the phone turning on: Android forgets the alarms when it turns off. */
class NoticeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val app = context.applicationContext as NuvoraApp
        // Android keeps the app awake until it finishes.
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                app.notifier.tellDue()
            } finally {
                pending.finish()
            }
        }
    }
}
