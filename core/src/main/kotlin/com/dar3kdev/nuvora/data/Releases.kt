package com.dar3kdev.nuvora.data

import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request

// Where each version is published. Nothing is downloaded from anywhere else.
private const val RELEASES = "https://github.com/DaR3kDev/nuvora/releases"
private const val LATEST = "https://api.github.com/repos/DaR3kDev/nuvora/releases/latest"
private const val APK = "Nuvora.apk"

data class Release(
    val version: String,
    /** In bytes. */
    val size: Long,
    val url: String,
    /** What it brings, as `CHANGELOG.md` tells it. */
    val notes: List<String>,
)

@Serializable
private class Published(
    @SerialName("tag_name") val tag: String,
    val body: String? = null,
    val assets: List<Asset>,
) {
    @Serializable
    class Asset(val name: String, val size: Long, @SerialName("browser_download_url") val url: String)
}

private val json = Json { ignoreUnknownKeys = true }

/** What GitHub answers, or nothing if it has no app to install. */
fun toRelease(answer: String): Release? {
    val published = try {
        json.decodeFromString<Published>(answer)
    } catch (_: IllegalArgumentException) {
        return null
    }
    if (!Regex("v\\d+\\.\\d+\\.\\d+").matches(published.tag)) return null
    val version = published.tag.drop(1)
    val apk = published.assets.find { it.name == APK } ?: return null
    if (apk.size <= 0 || apk.url != "$RELEASES/download/v$version/$APK") return null
    return Release(version, apk.size, apk.url, notesOf(published.body.orEmpty()))
}

/** The list that `.github/release.sh` writes under "Novedades". */
private fun notesOf(body: String): List<String> =
    body.replace("\r", "").substringAfter("\n## Novedades\n", "").substringBefore("\n---\n")
        .split(Regex("(?m)^- ")).drop(1).map { it.replace(Regex("\\s+"), " ").trim() }

/** By number: 2.10.0 comes after 2.9.0. */
fun isNewer(version: String, installed: String): Boolean {
    val (a, b) = listOf(version, installed).map { it.substringBefore('-').split('.').map(String::toInt) }
    val at = a.indices.find { a[it] != b[it] } ?: return false
    return a[at] > b[at]
}

/** 116774843 → "117 MB" */
fun formatSize(bytes: Long) = "${maxOf(1, Math.round(bytes / 1_000_000.0))} MB"

class Releases {
    private val client = OkHttpClient.Builder().callTimeout(15, TimeUnit.SECONDS).build()

    // A big file takes a while: only a connection that hangs is given up.
    private val slow = client.newBuilder().callTimeout(0, TimeUnit.SECONDS).build()

    @Throws(IOException::class)
    suspend fun latest(): Release = withContext(Dispatchers.IO) {
        val request = Request.Builder().url(LATEST).header("Accept", "application/vnd.github+json").build()
        client.newCall(request).execute().use { answer ->
            answer.takeIf { it.isSuccessful }?.let { toRelease(it.body.string()) }
                ?: throw IOException("GitHub did not answer with a version.")
        }
    }

    /** Leaves the file complete or fails. `onPercent` tells how much has arrived, from 0 to 100. */
    @Throws(IOException::class)
    suspend fun download(release: Release, file: File, onPercent: (Int) -> Unit) = withContext(Dispatchers.IO) {
        file.parentFile?.mkdirs()
        slow.newCall(Request.Builder().url(release.url).build()).execute().use { answer ->
            if (!answer.isSuccessful) throw IOException("The file did not arrive.")
            val part = ByteArray(64 * 1024)
            var total = 0L
            file.outputStream().use { output ->
                val input = answer.body.byteStream()
                while (true) {
                    currentCoroutineContext().ensureActive()
                    val read = input.read(part)
                    if (read < 0) break
                    output.write(part, 0, read)
                    total += read
                    if (total > release.size) throw IOException("The file is not the one that was announced.")
                    onPercent((total * 100 / release.size).toInt())
                }
            }
            if (total != release.size) throw IOException("The file is not complete.")
        }
    }
}
