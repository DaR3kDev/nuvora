package com.dar3kdev.nuvora

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.data.Exported
import com.dar3kdev.nuvora.domain.Columns
import com.dar3kdev.nuvora.domain.ImportChoices
import com.dar3kdev.nuvora.domain.Table

/** The file that is being imported. It is kept while the phone turns, and forgotten on leaving, unless it is half done. */
class ImportDraft {
    var name by mutableStateOf("")
        private set
    var table by mutableStateOf<Table?>(null)
        private set
    var columns by mutableStateOf<Columns>(emptyMap())
    var choices by mutableStateOf<ImportChoices?>(null)

    /** How many were in the file, once they are saved. */
    var sent by mutableStateOf<Int?>(null)

    /** The new ones. They last if the connection is lost halfway: the button sends the rest. */
    var added by mutableStateOf(emptyList<String>())

    /** Some are saved and the rest are not. */
    val isHalfDone: Boolean get() = added.isNotEmpty() && sent == null

    fun open(name: String, table: Table) {
        this.name = name
        this.table = table
        columns = table.columns
        sent = null
        added = emptyList()
    }
}

/** What was downloaded, until it is in the file that the person chooses. */
class ExportDraft {
    var ready by mutableStateOf<Exported?>(null)
}
