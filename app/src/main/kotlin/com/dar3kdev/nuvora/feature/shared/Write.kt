package com.dar3kdev.nuvora.feature.shared

import androidx.compose.runtime.Composable
import androidx.compose.runtime.saveable.rememberSaveable
import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.data.Record
import java.util.UUID

/** Changes something on the server: what to say when it is done, what to do then, and the change. */
typealias Write = (notice: String, onSaved: () -> Unit, action: suspend NuvoraApi.() -> Unit) -> Unit

/** Chosen once: pressing "Guardar" again after a lost connection saves it only once. */
@Composable
fun rememberRecord(id: String?): Record {
    val chosen = rememberSaveable { id ?: UUID.randomUUID().toString() }
    return Record(chosen, isNew = id == null)
}
