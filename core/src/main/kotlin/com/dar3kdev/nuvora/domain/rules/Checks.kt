package com.dar3kdev.nuvora.domain.rules

import kotlin.math.absoluteValue

// What can be saved. Each check answers with what to say when something is wrong, or null. The server
// checks it again: this only avoids sending what it is going to refuse.

private class Refused(val reason: String) : Exception(reason, null, false, false)

private inline fun check(rules: () -> Unit): String? = try {
    rules()
    null
} catch (refused: Refused) {
    refused.reason
}

private fun ensure(valid: Boolean, message: String) {
    if (!valid) throw Refused(message)
}

/** Whole characters, as the server counts them: an emoji is one. */
private fun length(text: String) = text.trim().let { it.codePointCount(0, it.length) }

private fun amount(value: Long) {
    ensure(value >= 1, "Escribe un valor mayor que cero.")
    ensure(value <= MAX_AMOUNT, "El valor es demasiado grande.")
}

private fun name(text: String, missing: String, max: Int = 40) {
    ensure(length(text) > 0, missing)
    ensure(length(text) <= max, "El nombre admite máximo $max caracteres.")
}

private fun note(text: String) = ensure(length(text) <= 120, "La nota admite máximo 120 caracteres.")

private fun date(text: String, message: String = "Escribe la fecha como AAAA-MM-DD, por ejemplo 2026-01-31.") =
    ensure(readDay(text) != null, message)

/** An income or an expense. */
fun checkMovement(value: Long, categoryId: String, accountId: String, date: String, text: String): String? = check {
    amount(value)
    ensure(categoryId.isNotEmpty(), "Elige una categoría.")
    ensure(accountId.isNotEmpty(), "Elige una cuenta.")
    date(date)
    note(text)
}

fun checkTransfer(value: Long, fromAccountId: String, toAccountId: String, date: String, text: String): String? = check {
    amount(value)
    ensure(fromAccountId.isNotEmpty(), "Elige de qué cuenta sale.")
    ensure(toAccountId.isNotEmpty(), "Elige a qué cuenta llega.")
    ensure(fromAccountId != toAccountId, "Elige dos cuentas distintas.")
    date(date)
    note(text)
}

fun checkAccount(text: String, initialBalance: Long, creditLimit: Long?, cutoffDay: Int?, paymentDay: Int?): String? =
    check {
        name(text, "Escribe un nombre para la cuenta.")
        ensure(initialBalance.absoluteValue <= MAX_AMOUNT, "El saldo inicial es demasiado grande.")
        if (creditLimit != null) {
            ensure(creditLimit >= 1, "Escribe un cupo mayor que cero.")
            ensure(creditLimit <= MAX_AMOUNT, "El cupo es demasiado grande.")
        }
        ensure(cutoffDay == null || cutoffDay in 1..31, "Escribe un día de corte entre 1 y 31.")
        ensure(paymentDay == null || paymentDay in 1..31, "Escribe un día de pago entre 1 y 31.")
        ensure(
            (cutoffDay == null) == (paymentDay == null),
            "Escribe los dos días, el de corte y el de pago, o ninguno.",
        )
    }

fun checkPocket(text: String, accountId: String, goal: Long?): String? = check {
    name(text, "Escribe un nombre para la cajita.")
    ensure(accountId.isNotEmpty(), "Elige una cuenta.")
    if (goal != null) amount(goal)
}

fun checkCategory(text: String): String? = check { name(text, "Escribe un nombre para la categoría.") }

fun checkBudget(limit: Long): String? = check {
    ensure(limit >= 1, "Escribe un tope mayor que cero.")
    ensure(limit <= MAX_AMOUNT, "El tope es demasiado grande.")
}

/** Money that someone owes. Without `dueDate` it has no date to be paid. */
fun checkDebt(person: String, value: Long, date: String, dueDate: String?, text: String): String? = check {
    name(person, "Escribe con quién es la deuda.")
    amount(value)
    for (day in listOfNotNull(date, dueDate)) date(day, "Escribe la fecha como AAAA-MM-DD.")
    note(text)
    ensure(dueDate == null || dueDate >= date, "La fecha para pagar no puede ser antes de la deuda.")
}

/** The parts in which a salary is shared out. A percentage that cannot be read is null. */
fun checkPlan(names: List<String>, percents: List<Double?>): String? = check {
    ensure(names.isNotEmpty(), "Agrega al menos una parte.")
    for ((name, percent) in names.zip(percents)) {
        name(name, "Escribe un nombre.", max = 30)
        ensure(
            percent != null && percent in 1.0..100.0,
            "Escribe un porcentaje entre 1 y 100, con máximo dos decimales.",
        )
    }
    val total = sumPercents(percents.filterNotNull())
    ensure(total <= 100, "Las partes suman ${formatPercent(total)} %. El máximo es 100 %.")
    ensure(
        names.distinctBy { it.trim().lowercase() }.size == names.size,
        "Hay dos partes con el mismo nombre.",
    )
}
