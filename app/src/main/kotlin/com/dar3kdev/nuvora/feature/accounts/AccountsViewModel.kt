package com.dar3kdev.nuvora.feature.accounts

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.domain.AccountInput
import com.dar3kdev.nuvora.domain.CardAnswer

/** What to pay of the card that is open, and the changes of any account. The accounts are in the `Book`. */
class AccountsViewModel(link: AppLink, cardId: String?) :
    FeatureViewModel<CardAnswer>(link, cardId?.let(Questions::card)) {
    fun save(record: Record, input: AccountInput, onSaved: () -> Unit) =
        change(if (record.isNew) "Cuenta creada: ${input.name}" else "Cuenta actualizada", onSaved) { save(record, input) }

    fun setArchived(id: String, archived: Boolean) =
        change(if (archived) "Cuenta archivada" else "Cuenta activa", {}) { setArchived(id, archived) }

    fun delete(id: String, onDeleted: () -> Unit) = change("Cuenta eliminada", onDeleted) { deleteAccount(id) }
}
