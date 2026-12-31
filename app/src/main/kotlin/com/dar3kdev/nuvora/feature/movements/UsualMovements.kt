package com.dar3kdev.nuvora.feature.movements

import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Transaction

/** The account to start with: the only one, or the first of `usual` that is still open. */
fun usualAccount(accounts: List<Account>, usual: List<String>): String =
    accounts.singleOrNull()?.id ?: usual.find { id -> accounts.any { it.id == id } }.orEmpty()

/** On how many days something has to repeat to be a habit. */
private const val TIMES = 3

/**
 * What is paid again and again for the same value, like the bus. The most repeated goes first.
 * `movements` go from the newest.
 */
fun frequentExpenses(movements: List<Transaction>) = movements
    // Something that repeats by itself does not have to be written.
    .filter { it.type == MovementType.Expense && it.installments == 1 && !it.id.endsWith("_${it.date}") }
    .groupBy { listOf(it.amount, it.categoryId, it.accountId, it.note.lowercase()) }.values
    .map { same -> same.first() to same.distinctBy { it.date }.size }
    .filter { it.second >= TIMES }
    .sortedByDescending { it.second }
    .take(4)
    .map { it.first }
