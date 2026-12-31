package com.dar3kdev.nuvora.feature.movements

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.TransferInput
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.navigation.Kind

/** Saves, corrects and deletes movements. They are in the `Book`, so there is nothing to read. */
class MovementsViewModel(
    link: AppLink,
    /** Says whether, without a connection, it stayed on the phone. */
    private val sendOrKeep: suspend (Waiting) -> Boolean,
) : FeatureViewModel<Unit>(link, question = null) {
    fun save(record: Record, input: TransactionInput, category: String?, onSaved: () -> Unit) {
        val notice = (if (input.type == MovementType.Income) "Ingreso guardado: " else "Gasto guardado: ") + describe(input.amount, category)
        if (record.isNew) create(notice, onSaved, Waiting(record.id, input.note.ifEmpty { category.orEmpty() }, transaction = input))
        else change(notice, onSaved) { save(record, input) }
    }

    fun save(record: Record, input: TransferInput, target: String?, onSaved: () -> Unit) {
        val notice = "Transferencia guardada: ${formatMoney(input.amount)} a $target"
        if (record.isNew) create(notice, onSaved, Waiting(record.id, input.note.ifEmpty { "Transferencia" }, transfer = input))
        else change(notice, onSaved) { save(record, input) }
    }

    private fun create(notice: String, onSaved: () -> Unit, item: Waiting) = change(onSaved) {
        if (sendOrKeep(item)) "Guardado en este teléfono, por enviar" else notice
    }

    fun delete(id: String, kind: Kind, onDeleted: () -> Unit) = when (kind) {
        Kind.Transfer -> change("Transferencia eliminada", onDeleted) { deleteTransfer(id) }
        Kind.Income -> change("Ingreso eliminado", onDeleted) { deleteTransaction(id) }
        Kind.Expense -> change("Gasto eliminado", onDeleted) { deleteTransaction(id) }
    }
}

/** "$ 35.000 en Mercado". */
fun describe(amount: Long, category: String?) =
    if (category == null) formatMoney(amount) else "${formatMoney(amount)} en $category"
