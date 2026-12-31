package com.dar3kdev.nuvora

import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.CardAnswer
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.Device
import com.dar3kdev.nuvora.domain.History
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.PocketMovement
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.Transaction
import kotlinx.serialization.KSerializer
import kotlinx.serialization.serializer

/** Something that several parts of the app ask the server, and that is remembered by its `key`. */
class Question<T : Any>(val key: String, val type: KSerializer<T>, val read: suspend NuvoraApi.() -> T)

private inline fun <reified T : Any> question(key: String, noinline read: suspend NuvoraApi.() -> T) =
    Question(key, serializer<T>(), read)

object Questions {
    val recurring: Question<List<Recurring>> = question("recurring") { recurring() }
    val debts: Question<List<Debt>> = question("debts") { debts() }
    fun pocketHistory(id: String): Question<List<PocketMovement>> = question("pocket-$id") { pocketMovements(id) }
    fun card(accountId: String): Question<CardAnswer> = question("card-$accountId") { card(accountId) }
    val devices: Question<List<Device>> = question("devices") { devices() }

    /** Up to that month. */
    fun history(month: Month): Question<History> = question("history-${month.key}") { history(month) }
    fun budgets(month: Month): Question<List<Budget>> = question("budgets-${month.key}") { budgets(month) }
    fun salary(month: Month): Question<SalaryMonth> = question("salary-${month.key}") { salary(month) }
    fun transactions(month: Month): Question<List<Transaction>> = question("transactions-${month.key}") { transactions(month) }
    fun summary(month: Month): Question<Summary> = question("summary-${month.key}") { summary(month) }
    fun streak(day: String): Question<Streak> = question("streak-$day") { streak(day) }
}
