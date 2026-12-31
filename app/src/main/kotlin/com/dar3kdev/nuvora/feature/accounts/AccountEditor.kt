package com.dar3kdev.nuvora.feature.accounts

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.Deletion
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountInput
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.rules.checkAccount
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import kotlin.math.abs

@Composable
fun AccountEditor(
    account: Account?,
    form: FormState,
    onSave: (Record, AccountInput) -> Unit,
    onDelete: (id: String) -> Unit,
    onBack: () -> Unit,
) {
    val record = rememberRecord(account?.id)
    val isNew = record.isNew
    var name by rememberSaveable { mutableStateOf(account?.name.orEmpty()) }
    var type by rememberSaveable { mutableStateOf(account?.type ?: AccountType.Cash) }
    // Apart from the amount, because number pads have no minus key.
    var owes by rememberSaveable { mutableStateOf((account?.initialBalance ?: 0) < 0) }
    var initial by rememberSaveable { mutableLongStateOf(abs(account?.initialBalance ?: 0)) }
    var limit by rememberSaveable { mutableLongStateOf(account?.creditLimit ?: 0) }
    var cutoff by rememberSaveable { mutableStateOf(account?.cutoffDay?.toString().orEmpty()) }
    var payment by rememberSaveable { mutableStateOf(account?.paymentDay?.toString().orEmpty()) }
    val card = type == AccountType.Card
    val input = AccountInput(
        name.trim(), type, if (owes) -initial else initial,
        limit.takeIf { card && it > 0 },
        cutoff.toIntOrNull().takeIf { card },
        payment.toIntOrNull().takeIf { card },
    )
    FormPage(
        if (isNew) "Nueva cuenta" else "Editar cuenta",
        form,
        problem = input.run { checkAccount(name, initialBalance, creditLimit, cutoffDay, paymentDay) },
        onSave = { onSave(record, input) },
        onBack = onBack,
        deletion = if (isNew) null else Deletion(
            "¿Eliminar «${account?.name}»?", "Solo se puede si no tiene movimientos ni cajitas.",
        ) { onDelete(record.id) },
    ) {
        TextField("Nombre", name, { name = it }, max = 40, example = "Ej. Billetera", focused = isNew)
        Choices("Tipo") {
            for (one in AccountType.entries) {
                Choice(one.label, one == type) {
                    type = one
                    // A card usually starts with a debt, and the rest with money.
                    if (isNew) owes = one == AccountType.Card
                }
            }
        }
        Choices(if (isNew) "Hoy en esta cuenta" else "Al empezar a usar Nuvora") {
            Choice("Tengo", !owes) { owes = false }
            Choice("Debo", owes) { owes = true }
        }
        MoneyField(
            if (!isNew) "Saldo inicial" else if (owes) "¿Cuánto debes?" else "¿Cuánto tienes?",
            initial,
            { initial = it },
            hint = if (isNew) "Nuvora parte de este valor y lo cambia con cada movimiento" else null,
        )
        if (card) {
            MoneyField(
                "Cupo (opcional)", limit, { limit = it },
                hint = "Para ver cuánto te queda disponible en la tarjeta",
            )
            TextField(
                "Día de corte (opcional)", cutoff, { cutoff = it }, max = 2, number = true,
                hint = "Lo que compres después entra en el siguiente extracto", example = "Ej. 15",
            )
            TextField("Día de pago (opcional)", payment, { payment = it }, max = 2, number = true,
                hint = "Con los dos días, Nuvora te dice cuánto pagar y cuándo", example = "Ej. 5",
            )
        }
    }
}
