package com.dar3kdev.nuvora.feature.pockets

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketInput
import com.dar3kdev.nuvora.domain.PocketMove
import com.dar3kdev.nuvora.domain.PocketMoveType
import com.dar3kdev.nuvora.domain.PocketMovement
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.rules.formatMoney

/** The history of the pocket that is open, and the changes of any of them. The pockets are in the `Book`. */
class PocketsViewModel(link: AppLink, historyOf: String?) :
    FeatureViewModel<List<PocketMovement>>(link, historyOf?.let(Questions::pocketHistory), keep = false) {
    fun save(record: Record, input: PocketInput, onSaved: () -> Unit) =
        change(if (record.isNew) "Cajita creada. Ya puedes hacer tu primer aporte" else "Cajita actualizada", onSaved) {
            save(record, input)
        }

    fun setStatus(id: String, status: PocketStatus) =
        change("Cajita ${status.label.lowercase()}", {}) { setStatus(id, status) }

    fun delete(id: String, onDeleted: () -> Unit) = change("Cajita eliminada", onDeleted) { deletePocket(id) }

    fun move(id: String, pocket: Pocket, input: PocketMove, onSaved: () -> Unit) {
        val amount = formatMoney(input.amount)
        val notice = when (input.type) {
            PocketMoveType.Deposit -> "Aporte guardado: $amount en ${pocket.name}"
            PocketMoveType.Withdrawal -> "Retiro guardado: $amount de ${pocket.name}"
            PocketMoveType.Transfer -> "Traslado guardado: $amount de ${pocket.name}"
        }
        change(notice, onSaved) { move(id, input) }
    }
}
