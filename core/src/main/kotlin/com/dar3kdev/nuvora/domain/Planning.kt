package com.dar3kdev.nuvora.domain

import com.dar3kdev.nuvora.domain.rules.nextDate
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

// What helps to plan: budgets, what repeats, debts, and how the salary is shared out.

/** The most to spend each month in a category. It has the id of the category. */
@Serializable
data class Budget(val id: String, val name: String, val limit: Long, val spent: Long) {
    val left: Long get() = limit - spent
    val exceeded: Boolean get() = left < 0

    /** From 0 to 1. */
    val part: Float get() = (spent.toFloat() / limit).coerceIn(0f, 1f)
    val near: Boolean get() = !exceeded && spent * 100 >= limit * 80
}

/** How it is going, in a few words. `money` writes the amounts. */
fun leftOf(budget: Budget, money: (Long) -> String): String = when {
    budget.left == 0L -> "Llegaste al tope"
    budget.exceeded -> "Te pasaste por ${money(-budget.left)}"
    else -> "Quedan ${money(budget.left)}"
}

@Serializable
enum class Frequency(val label: String) {
    @SerialName("weekly") Weekly("Cada semana"),
    @SerialName("fortnight") Fortnight("Cada quincena"),
    @SerialName("monthly") Monthly("Cada mes"),
    @SerialName("yearly") Yearly("Cada año");

    /** What repeats like this and started on `start`, the first time after `after`. */
    fun next(start: String, after: String): String = nextDate(start, name.lowercase(), after)
}

/** An income or expense that the server records by itself. Its `date` is the next one. */
@Serializable
data class Recurring(
    val id: String,
    val type: MovementType,
    val amount: Long,
    val date: String,
    val note: String,
    val accountId: String,
    val accountName: String,
    val categoryId: String,
    val categoryName: String,
    val categoryIcon: String,
    val frequency: Frequency,
    val active: Boolean,
    /** The first one, from which the rest are counted. */
    val startDate: String = date,
)

@Serializable
data class RecurringInput(
    val type: MovementType,
    val amount: Long,
    val categoryId: String,
    val accountId: String,
    val date: String,
    val note: String,
    val frequency: Frequency,
    val active: Boolean,
)

@Serializable
enum class DebtKind(val label: String) {
    @SerialName("owe") Owe("Debo"),
    @SerialName("lent") Lent("Me deben"),
}

@Serializable
data class DebtPayment(
    val id: String,
    val amount: Long,
    /** Nothing when the money did not go through any account. */
    val accountId: String? = null,
    val date: String,
)

@Serializable
data class Debt(
    val id: String,
    val kind: DebtKind,
    val person: String,
    val amount: Long,
    val accountId: String? = null,
    val date: String,
    val dueDate: String? = null,
    val note: String = "",
    val paid: Long,
    /** From the newest. */
    val payments: List<DebtPayment>,
) {
    val left: Long get() = amount - paid

    /** What can be paid while editing a payment: the saved one is being replaced. */
    fun leftWithout(paymentId: String): Long = left + (payments.find { it.id == paymentId }?.amount ?: 0)
}

@Serializable
data class DebtInput(
    val kind: DebtKind,
    val person: String,
    val amount: Long,
    val accountId: String?,
    val date: String,
    val dueDate: String?,
    val note: String,
)

@Serializable
data class PaymentInput(val amount: Long, val accountId: String?, val date: String)

/** What a debt moved in an account, with its sign. */
data class DebtEntry(val id: String, val debtId: String, val title: String, val date: String, val change: Long)

/** What the debts moved in an account between two days, from the newest. */
fun List<Debt>.entriesIn(accountId: String, days: ClosedRange<String>): List<DebtEntry> = flatMap { debt ->
    val owe = debt.kind == DebtKind.Owe
    val sign = if (owe) 1 else -1
    val start = if (owe) "Te prestó ${debt.person}" else "Le prestaste a ${debt.person}"
    val paid = if (owe) "Le pagaste a ${debt.person}" else "Te pagó ${debt.person}"
    listOf(debt.accountId to DebtEntry(debt.id, debt.id, start, debt.date, sign * debt.amount)) +
        debt.payments.map { it.accountId to DebtEntry(it.id, debt.id, paid, it.date, -sign * it.amount) }
}.filter { (account, entry) -> account == accountId && entry.date in days }
    .map { it.second }
    .sortedByDescending(DebtEntry::date)

@Serializable
enum class PartKind(val label: String) {
    /** A limit not to go over. */
    @SerialName("spend") Spend("Para gastar"),

    /** A goal to reach. */
    @SerialName("save") Save("Para ahorrar"),
}

@Serializable
data class SalaryPart(
    val id: String,
    val name: String,
    val percent: Double,
    val kind: PartKind,
    /** The expenses that count in it. */
    val categoryIds: List<String>,
    /** The pocket that fills a part to save. Without it, the ones that are in no other part. */
    val pocketId: String?,
)

/** Without a salary, the incomes of each month are shared out instead. */
@Serializable
data class SalaryPlan(val salary: Long?, val parts: List<SalaryPart>)

@Serializable
data class SpentIn(val id: String, val name: String, val total: Long)

@Serializable
data class PartStatus(
    val id: String,
    val name: String,
    val kind: PartKind,
    val assigned: Long,
    /** The expenses of its categories, plus `pocketed`. */
    val used: Long,
    val pocketed: Long,
    val categories: List<SpentIn>,
) {
    val left: Long get() = assigned - used
    val exceeded: Boolean get() = kind == PartKind.Spend && left < 0

    /** From 0 to 1. */
    val part: Float
        get() = if (assigned > 0) (used.toFloat() / assigned).coerceIn(0f, 1f) else if (used > 0) 1f else 0f
}

/** How a part is going, in a few words. */
fun leftOf(part: PartStatus, money: (Long) -> String): String = when {
    part.assigned == 0L && part.used == 0L -> "Sin dinero asignado"
    part.kind == PartKind.Save -> if (part.left <= 0) "Meta cumplida" else "Faltan ${money(part.left)}"
    part.exceeded -> "Te pasaste por ${money(-part.left)}"
    else -> "Quedan ${money(part.left)}"
}

/** Money of the month that no part counts. */
@Serializable
data class Unassigned(val used: Long, val pocketed: Long, val categories: List<SpentIn>)

@Serializable
data class SalaryMonth(
    val plan: SalaryPlan? = null,
    val total: Long,
    val parts: List<PartStatus>,
    val unassigned: Unassigned,
)

/** Six months side by side, from the oldest. */
@Serializable
data class History(val months: List<Totals>, val categories: List<Spending>) {
    @Serializable
    data class Totals(val month: Month, val income: Long, val expense: Long)

    /** `totals` go in the same order as the months. */
    @Serializable
    data class Spending(val id: String, val name: String, val totals: List<Long>)

    /** What a category takes in a usual month, or 0. The months before using Nuvora do not count. */
    fun usual(categoryId: String): Long {
        val totals = categories.find { it.id == categoryId }?.totals ?: return 0
        val used = months.indices.filter { months[it].income > 0 || months[it].expense > 0 }.takeLast(3)
        return if (used.isEmpty()) 0 else Math.round(used.sumOf { totals[it] }.toDouble() / used.size)
    }
}

/** What to pay of a credit card and when, without interest. */
@Serializable
data class CardStatus(val toPay: Long, val paymentDate: String, val next: Long, val nextCutoff: String)

@Serializable
data class CardAnswer(val status: CardStatus? = null)

/** Days in a row with something written down. */
@Serializable
data class Streak(val days: Int, val today: Boolean)

/** What narrows a search. What is not wanted is left out. */
@Serializable
data class SearchQuery(
    val text: String = "",
    /** "expense", "income" or "transfer". */
    val kind: String? = null,
    val from: String? = null,
    val to: String? = null,
    val min: Long? = null,
    val max: Long? = null,
) {
    val filters: Int get() = listOfNotNull(kind, from, to, min, max).size
    val isEmpty: Boolean get() = text.isEmpty() && filters == 0
}

@Serializable
data class Found(
    val transactions: List<Transaction>,
    /** Can be more than the ones that come. */
    val count: Int,
    val income: Long,
    val expense: Long,
    /** Not in `count`. */
    val transfers: List<Transfer>,
)

@Serializable
data class CategoryInput(val name: String, val type: MovementType, val icon: String, val salaryPartId: String?)
