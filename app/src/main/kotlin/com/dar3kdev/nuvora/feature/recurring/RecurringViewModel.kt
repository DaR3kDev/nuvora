package com.dar3kdev.nuvora.feature.recurring

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.RecurringInput

/** What repeats, while one of its screens is open. */
class RecurringViewModel(link: AppLink, forForm: Boolean) :
    FeatureViewModel<List<Recurring>>(link, Questions.recurring, forForm = forForm) {
    fun save(record: Record, input: RecurringInput, onSaved: () -> Unit) {
        val notice = if (input.active) "Movimiento guardado. Nuvora lo anotará en su fecha"
        else "Movimiento en pausa. No se anotará hasta que lo reanudes"
        change(notice, onSaved) { save(record, input) }
    }

    fun delete(id: String, onDeleted: () -> Unit) = change("Ya no se repite", onDeleted) { deleteRecurring(id) }
}
