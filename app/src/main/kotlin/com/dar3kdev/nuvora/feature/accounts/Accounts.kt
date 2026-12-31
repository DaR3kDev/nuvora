package com.dar3kdev.nuvora.feature.accounts

import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.SectionHeader
import com.dar3kdev.nuvora.design.Total
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Movement
import com.dar3kdev.nuvora.domain.Transfer
import com.dar3kdev.nuvora.domain.rules.count
import com.dar3kdev.nuvora.feature.shared.BankCard
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen

private val Account.icon: Int
    get() = when (type) {
        AccountType.Cash -> Icons.Cash
        AccountType.Bank -> Icons.Bank
        AccountType.Savings -> Icons.Savings
        AccountType.Card -> Icons.Card
    }

/** Something about it that its name and its balance do not say. */
private val Account.detail: String?
    @Composable get() = when {
        reserved > 0 -> "Disponible ${money(available)}"
        creditLimit != null -> "Te quedan ${money(creditLimit!! + balance)}"
        // Many people name an account after its type: once is enough.
        type.label == name -> null
        else -> type.label
    }

@Composable
fun AccountsHeader(book: Book?, onOpen: (Screen) -> Unit) {
    val open = book?.openAccounts.orEmpty()
    SectionHeader("Cuentas") {
        if (open.isNotEmpty()) SecondButton("Crear") { onOpen(Screen.AccountEditor()) }
    }
    if (open.size > 1) Total("Total en tus cuentas", open.sumOf(Account::balance))
}

fun LazyListScope.accounts(book: Book, onOpen: (Screen) -> Unit) {
    val (archived, open) = book.accounts.partition(Account::archived)
    if (open.isEmpty()) {
        item("empty") {
            Empty(
                "Aún no tienes cuentas",
                "Crea una por cada lugar donde guardas dinero: efectivo, banco o tarjeta.",
                "Crear cuenta",
            ) { onOpen(Screen.AccountEditor()) }
        }
    }
    val (cards, others) = open.partition { it.type == AccountType.Card }
    if (others.isNotEmpty()) item("open") { AccountList(others, onOpen) }
    items(cards.size, key = { cards[it].id }) { BankCard(cards[it]) { onOpen(Screen.Account(cards[it].id)) } }
    if (open.size > 1) {
        item("transfer") {
            SecondButton("Transferir entre cuentas") { onOpen(Screen.Movement(Kind.Transfer)) }
        }
    }
    if (archived.isNotEmpty()) {
        item("archived") {
            Folded("Archivadas", count(archived.size, "cuenta", "cuentas")) { AccountList(archived, onOpen) }
        }
    }
}

@Composable
private fun AccountList(accounts: List<Account>, onOpen: (Screen) -> Unit) {
    val colors = MaterialTheme.colorScheme
    CardBox {
        for (one in accounts) {
            MoneyRow(
                one.name,
                money(one.balance),
                detail = one.detail,
                icon = one.icon,
                amountColor = if (one.balance < 0) colors.error else colors.onSurface,
            ) { onOpen(Screen.Account(one.id)) }
        }
    }
}
