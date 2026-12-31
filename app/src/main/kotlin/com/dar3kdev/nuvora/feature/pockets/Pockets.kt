package com.dar3kdev.nuvora.feature.pockets

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.SectionHeader
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.design.Total
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.rules.goalPercent
import com.dar3kdev.nuvora.feature.shared.PocketBox
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.toneAt
import com.dar3kdev.nuvora.feature.shared.toneOf
import com.dar3kdev.nuvora.navigation.Screen

private val Book.canCreatePocket get() = openAccounts.any { it.type != AccountType.Card }

@Composable
fun PocketsHeader(book: Book?, onOpen: (Screen) -> Unit) {
    val current = book?.pockets.orEmpty().filter { it.status != PocketStatus.Archived }
    SectionHeader("Cajitas") {
        if (current.isNotEmpty() && book?.canCreatePocket == true) SecondButton("Crear") { onOpen(Screen.PocketEditor()) }
    }
    if (current.isNotEmpty()) Total("Apartado en cajitas", current.sumOf(Pocket::balance))
}

fun LazyListScope.pockets(book: Book, onOpen: (Screen) -> Unit) {
    val (archived, current) = book.pockets.partition { it.status == PocketStatus.Archived }
    val canCreate = book.canCreatePocket
    if (current.isEmpty()) {
        item("empty") {
            Empty(
                "Aparta dinero para lo que quieres",
                if (canCreate) "Una cajita se llena poco a poco hasta su meta. El dinero sigue en tu cuenta, pero deja de contar como libre para gastar."
                else "Primero crea la cuenta donde está ese dinero.",
                if (canCreate) "Crear cajita" else "Crear cuenta",
                picture = { PocketBox("", 40, 100, toneAt(0), 124.dp, Modifier.width(128.dp)) },
            ) { onOpen(if (canCreate) Screen.PocketEditor() else Screen.AccountEditor()) }
        }
    } else {
        item("boxes") { PocketBoxes(current, onOpen) }
    }
    if (archived.isNotEmpty()) {
        item("archived") {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Title("Archivadas")
                CardBox {
                    for (one in archived) {
                        MoneyRow(one.name, money(one.balance), detail = one.accountName) {
                            onOpen(Screen.Pocket(one.id))
                        }
                    }
                }
            }
        }
    }
}

/** Two in a row on a phone, and more where they fit. */
@Composable
private fun PocketBoxes(pockets: List<Pocket>, onOpen: (Screen) -> Unit) = BoxWithConstraints {
    val columns = if (maxWidth < 560.dp) 2 else 3
    // The same one under all of them says nothing.
    val sameAccount = pockets.distinctBy(Pocket::accountId).size == 1
    Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
        for (row in pockets.chunked(columns)) {
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                for (one in row) {
                    PocketTile(one, toneOf(one.id, pockets), !sameAccount, Modifier.weight(1f)) { onOpen(Screen.Pocket(one.id)) }
                }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun PocketTile(pocket: Pocket, tone: Float, showsAccount: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val status = pocket.status.label.takeIf { pocket.status != PocketStatus.Active }
    val notes = listOfNotNull(pocket.accountName.takeIf { showsAccount }, status)
    Column(
        // Not clipped: the open lid goes over its place.
        modifier.clickable(role = Role.Button, onClick = onClick),
        Arrangement.spacedBy(12.dp),
    ) {
        PocketBox(pocket.id, pocket.balance, pocket.goalAmount, tone, 124.dp)
        Column {
            Text(pocket.name, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(money(pocket.balance), maxLines = 1, style = MaterialTheme.typography.labelLarge)
            Quiet(goalText(pocket) ?: "Sin meta")
            if (notes.isNotEmpty()) Quiet(notes.joinToString(", "))
        }
    }
}

/** "30 % de $ 5.000.000", or nothing for a pocket without a goal. */
@Composable
fun goalText(pocket: Pocket): String? =
    pocket.goalAmount?.let { "${goalPercent(pocket.balance, it)} % de ${money(it)}" }
