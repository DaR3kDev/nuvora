package com.dar3kdev.nuvora.feature.shared

import androidx.compose.runtime.Composable
import androidx.compose.runtime.saveable.rememberSaveable
import com.dar3kdev.nuvora.data.Record
import java.util.UUID

/** Chosen once: pressing "Guardar" again after a lost connection saves it only once. */
@Composable
fun rememberRecord(id: String?): Record {
    val chosen = rememberSaveable { id ?: UUID.randomUUID().toString() }
    return Record(chosen, isNew = id == null)
}
