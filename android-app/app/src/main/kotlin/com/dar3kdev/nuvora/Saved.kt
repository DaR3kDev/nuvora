package com.dar3kdev.nuvora

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import kotlinx.serialization.serializer

// What this version does not know goes back to how the app came.
private val json = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
}

/** A value that stays on the phone. The screens that read it see it change. */
class Saved<T>(context: Context, private val name: String, private val type: KSerializer<T>, private val none: T) {
    private val file = context.getSharedPreferences("preferences", Context.MODE_PRIVATE)

    var now: T by mutableStateOf(read())
        private set

    private fun read(): T = try {
        file.getString(name, null)?.let { json.decodeFromString(type, it) } ?: none
    } catch (_: IllegalArgumentException) {
        none
    }

    fun set(next: T) {
        now = next
        file.edit().putString(name, json.encodeToString(type, next)).apply()
    }
}

inline fun <reified T> Context.saved(name: String, none: T) = Saved(this, name, serializer<T>(), none)
