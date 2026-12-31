package com.dar3kdev.nuvora.platform

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import kotlinx.serialization.serializer

// What this version does not know goes back to how the app came.
private val json = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
}

/** A value that stays on the phone. Who follows `now` sees it change. */
class Saved<T>(context: Context, private val name: String, private val type: KSerializer<T>, private val none: T) {
    private val file = context.getSharedPreferences("preferences", Context.MODE_PRIVATE)

    private val mutable = MutableStateFlow(read())
    val now: StateFlow<T> = mutable.asStateFlow()

    private fun read(): T = try {
        file.getString(name, null)?.let { json.decodeFromString(type, it) } ?: none
    } catch (_: IllegalArgumentException) {
        none
    }

    fun set(next: T) {
        mutable.value = next
        file.edit().putString(name, json.encodeToString(type, next)).apply()
    }
}

inline fun <reified T> Context.saved(name: String, none: T) = Saved(this, name, serializer<T>(), none)
