package com.dar3kdev.nuvora.navigation

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** Where a notice or a widget takes to. */
@Serializable
data class Place(val section: Section? = null, val screen: Screen? = null)

private const val PLACE = "place"

/** By its name: the activity knows the screens, and from here they are not known. */
private const val ACTIVITY = "com.dar3kdev.nuvora.MainActivity"

fun Context.opening(place: Place): Intent = Intent().setClassName(this, ACTIVITY)
    .putExtra(PLACE, Json.encodeToString(place))
    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)

fun Context.openingLater(place: Place): PendingIntent = PendingIntent.getActivity(
    this, place.hashCode(), opening(place), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
)

/** Any app can send an intent: it only chooses which screen opens, and the lock is still asked. */
fun Intent.place(): Place? = try {
    getStringExtra(PLACE)?.let { Json.decodeFromString<Place>(it) }
} catch (_: IllegalArgumentException) {
    null
}
