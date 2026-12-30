package com.dar3kdev.nuvora.core

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

// What the routes of the server answer and take. The fields that are not used here are ignored.

@Serializable
data class User(
    val id: String,
    val name: String,
    /** Day of the month on which it starts for them. */
    val monthStart: Int? = null,
    /** Who registered with an email may not have one. */
    val username: String? = null,
    val email: String? = null,
    /** The name of a drawing. Nothing for the initial of the name. */
    val image: String? = null,
    val createdAt: String? = null,
) {
    val since: LocalDate? get() = createdAt?.let {
        runCatching { Instant.parse(it).atZone(ZoneId.systemDefault()).toLocalDate() }.getOrNull()
    }
}

/** Where someone is signed in. The times are milliseconds since 1970. */
@Serializable
data class Device(
    val id: String,
    /** "Chrome en Windows" */
    val name: String,
    /** Whether it is a phone with the app. */
    val isApp: Boolean,
    /** The one that is asking. */
    val current: Boolean,
    val since: Long,
    val lastUsed: Long,
)

@Serializable
data class CategoryTotal(val id: String, val name: String, val icon: String, val total: Long)

@Serializable
data class Summary(
    /** Sum of every account today, whatever month is shown. */
    val balance: Long,
    /** Part of `balance` that is set aside in pockets. */
    val reserved: Long,
    val accountCount: Int,
    val income: Long,
    val expense: Long,
    /** Highest first. */
    val expensesByCategory: List<CategoryTotal>,
) {
    val available: Long get() = balance - reserved
}

@Serializable
enum class MovementType {
    @SerialName("expense") Expense,
    @SerialName("income") Income,
}

@Serializable
data class Category(
    val id: String,
    val name: String,
    val type: MovementType,
    val icon: String,
    /** The part of the salary where its expenses count. */
    val salaryPartId: String? = null,
)

/** What the list of a month has: incomes, expenses and transfers. */
sealed interface Movement {
    val id: String
    val amount: Long
    val date: String
    val note: String
}

@Serializable
data class Transaction(
    override val id: String,
    val type: MovementType,
    override val amount: Long,
    override val date: String,
    override val note: String,
    val accountId: String,
    val accountName: String,
    val categoryId: String,
    val categoryName: String,
    val categoryIcon: String,
    val installments: Int = 1,
) : Movement

@Serializable
data class Transfer(
    override val id: String,
    override val amount: Long,
    override val date: String,
    override val note: String,
    val fromAccountId: String,
    val toAccountId: String,
    val fromName: String,
    val toName: String,
) : Movement

@Serializable
data class TransactionInput(
    val type: MovementType,
    val amount: Long,
    val categoryId: String,
    val accountId: String,
    val date: String,
    val note: String,
    val installments: Int = 1,
)

@Serializable
data class TransferInput(
    val amount: Long,
    val fromAccountId: String,
    val toAccountId: String,
    val date: String,
    val note: String,
)

@Serializable
enum class AccountType(val label: String) {
    @SerialName("cash") Cash("Efectivo"),
    @SerialName("bank") Bank("Banco"),
    @SerialName("savings") Savings("Ahorros"),
    @SerialName("card") Card("Tarjeta de crédito"),
}

@Serializable
data class Account(
    val id: String,
    val name: String,
    val type: AccountType,
    val balance: Long,
    val reserved: Long,
    val initialBalance: Long,
    val archived: Boolean,
    val creditLimit: Long? = null,
    val cutoffDay: Int? = null,
    val paymentDay: Int? = null,
) {
    val available: Long get() = balance - reserved
}

@Serializable
data class AccountInput(
    val name: String,
    val type: AccountType,
    /** Negative when the account starts in debt. */
    val initialBalance: Long,
    val creditLimit: Long? = null,
    val cutoffDay: Int? = null,
    val paymentDay: Int? = null,
)

@Serializable
enum class PocketStatus(val label: String) {
    @SerialName("active") Active("Activa"),
    @SerialName("paused") Paused("En pausa"),
    @SerialName("completed") Completed("Completada"),
    @SerialName("archived") Archived("Archivada");

    /** Whether money can be added to it. */
    val receives: Boolean get() = this == Active || this == Paused
}

@Serializable
data class Pocket(
    val id: String,
    val name: String,
    val balance: Long,
    val status: PocketStatus,
    val accountId: String,
    val accountName: String,
    val description: String = "",
    val goalAmount: Long? = null,
    val deadline: String? = null,
    val autoAmount: Long? = null,
    val autoDay: Int? = null,
    val incomePercent: Double = 0.0,
)

@Serializable
data class PocketInput(
    val name: String,
    /** Fixed once the pocket exists: its money lives in this account. */
    val accountId: String,
    val goalAmount: Long?,
    val description: String = "",
    val deadline: String? = null,
    val autoAmount: Long? = null,
    val autoDay: Int? = null,
    val incomePercent: Double = 0.0,
)

@Serializable
enum class PocketMoveType {
    @SerialName("deposit") Deposit,
    @SerialName("withdrawal") Withdrawal,
    @SerialName("transfer") Transfer,
}

@Serializable
data class PocketMove(
    val type: PocketMoveType,
    val amount: Long,
    val note: String,
    val fromPocketId: String? = null,
    val toPocketId: String? = null,
)

@Serializable
data class PocketMovement(
    val id: String,
    val type: PocketMoveType,
    /** "manual", "schedule", "income", or "reversal" for an income that was later corrected. */
    val origin: String,
    val amount: Long,
    val toPocketId: String? = null,
    val fromName: String? = null,
    val toName: String? = null,
    val note: String,
    val date: String,
)
