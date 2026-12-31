package com.dar3kdev.nuvora.feature.debts

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtInput
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.PaymentInput
import com.dar3kdev.nuvora.domain.rules.formatMoney

/** The debts, while one of their screens is open. */
class DebtsViewModel(link: AppLink, forForm: Boolean) : FeatureViewModel<List<Debt>>(link, Questions.debts, forForm = forForm) {
    fun save(record: Record, input: DebtInput, onSaved: () -> Unit) {
        val said = if (input.kind == DebtKind.Owe) "Deuda guardada" else "Préstamo guardado"
        change("$said: ${formatMoney(input.amount)}, ${input.person}", onSaved) { save(record, input) }
    }

    fun delete(id: String, onDeleted: () -> Unit) = change("Deuda eliminada", onDeleted) { deleteDebt(id) }

    fun save(debt: Debt, record: Record, input: PaymentInput, onSaved: () -> Unit) =
        change(if (input.amount == debt.leftWithout(record.id)) "Deuda pagada" else "Abono guardado", onSaved) {
            save(debt.id, record, input)
        }

    fun deletePayment(debtId: String, id: String, onDeleted: () -> Unit) =
        change("Abono eliminado", onDeleted) { deletePayment(debtId, id) }
}
