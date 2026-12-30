package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.core.CategoryTotal
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.Pocket
import com.dar3kdev.nuvora.core.Summary
import com.dar3kdev.nuvora.rules.formatDay
import com.dar3kdev.nuvora.rules.formatMoney
import java.time.LocalDate

fun LazyListScope.home(
    state: State,
    book: Book,
    onOpen: (Screen) -> Unit,
    onMonth: (Month?) -> Unit,
    onSignOut: () -> Unit,
) {
    item("header") { Header(state.user?.name, onSignOut) }
    if (book.accounts.isEmpty()) {
        item("start") {
            Empty(
                "Empieza por tus cuentas",
                "Crea una por cada lugar donde guardas dinero: efectivo, banco o tarjeta.",
                "Crear cuenta",
            ) { onOpen(Screen.AccountEditor()) }
        }
        return
    }
    item("balance") { Balance(book.summary, book.pockets) { onOpen(Screen.Pocket(it)) } }
    item("month") {
        MonthTotals(book.month, book.summary.income, book.summary.expense, state.loading, onMonth)
    }
    if (book.movements.isEmpty()) {
        item("empty") {
            Empty("Sin movimientos este mes", "Cuando registres un ingreso o un gasto, verás aquí el resumen.")
        }
        return
    }
    if (book.summary.expensesByCategory.isNotEmpty()) {
        item("categories") { Categories(book.summary.expensesByCategory, book.summary.expense) }
    }
    item("recent") {
        val today = "${LocalDate.now()}"
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Title("Últimos movimientos")
            CardBox {
                for (one in book.movements.take(5)) MovementRow(one, formatDay(one.date, today), onOpen)
            }
        }
    }
}

@Composable
private fun Header(name: String?, onSignOut: () -> Unit) {
    var asking by remember { mutableStateOf(false) }
    Row(Modifier.heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
        Image(
            painterResource(R.drawable.logo),
            contentDescription = null,
            Modifier.size(32.dp).clip(RoundedCornerShape(8.dp)),
        )
        PageTitle(name ?: "Nuvora", Modifier.weight(1f).padding(start = 12.dp))
        SymbolButton(Icons.Signout, "Cerrar sesión") { asking = true }
    }
    if (asking) {
        Confirm(
            "¿Cerrar la sesión?", "Tus datos siguen guardados en tu cuenta.", "Cerrar sesión",
            { asking = false }, onSignOut,
        )
    }
}

/** What is free to spend, and a bar where each block is the money of one pocket. */
@Composable
private fun Balance(summary: Summary, pockets: List<Pocket>, onPocket: (String) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val own = pockets.filter { it.balance > 0 }.sortedByDescending(Pocket::balance)
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Column {
            Text("Libre para gastar", color = colors.onSurfaceVariant)
            Text(
                formatMoney(summary.available),
                color = if (summary.available < 0) colors.error else colors.onBackground,
                style = MaterialTheme.typography.displayMedium,
            )
        }
        if (own.isEmpty()) return@Column
        CardBox {
            // The rows below say the same with words.
            Row(
                Modifier.padding(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 4.dp)
                    .fillMaxWidth().height(32.dp).clearAndSetSemantics {},
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                if (summary.available > 0) Block(summary.available, 1f)
                own.forEachIndexed { index, pocket -> Block(pocket.balance, toneAt(index)) }
            }
            own.forEachIndexed { index, pocket ->
                val mark = colors.primary.copy(alpha = toneAt(index))
                MoneyRow(pocket.name, formatMoney(pocket.balance), mark = mark) { onPocket(pocket.id) }
            }
            Row(Modifier.heightIn(min = 44.dp).padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Total en tus cuentas", Modifier.weight(1f), color = colors.onSurfaceVariant)
                Text(formatMoney(summary.balance), color = colors.onSurfaceVariant)
            }
        }
    }
}

private fun toneAt(index: Int) = maxOf(0.2f, 0.7f - index * 0.12f)

@Composable
private fun RowScope.Block(amount: Long, tone: Float) = Box(
    Modifier.weight(amount.toFloat()).fillMaxSize().clip(RoundedCornerShape(6.dp))
        .background(MaterialTheme.colorScheme.primary.copy(alpha = tone)),
)

@Composable
private fun MonthTotals(month: Month, income: Long, expense: Long, loading: Boolean, onMonth: (Month?) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        MonthPicker(month, !loading, onMonth)
        // With a large text they do not fit side by side, and an amount in two lines is misread.
        if (LocalDensity.current.fontScale > 1.3f) {
            Figure("Entró", income)
            Figure("Salió", expense)
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                Figure("Entró", income, Modifier.weight(1f))
                Figure("Salió", expense, Modifier.weight(1f))
            }
        }
        if (income > 0 || expense > 0) {
            val left = income - expense
            Quiet(
                if (left >= 0) "Entraron ${formatMoney(left)} más de lo que salió"
                else "Salieron ${formatMoney(-left)} más de lo que entró",
            )
        }
    }
}

@Composable
private fun Figure(label: String, amount: Long, modifier: Modifier = Modifier) {
    Column(modifier.semantics(mergeDescendants = true) {}) {
        Quiet(label)
        Text(formatMoney(amount), style = MaterialTheme.typography.titleLarge)
    }
}

@Composable
private fun Categories(totals: List<CategoryTotal>, expense: Long) {
    val colors = MaterialTheme.colorScheme
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Title("En qué gastaste")
        CardBox {
            totals.take(5).forEachIndexed { index, one ->
                Row(
                    Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                    Arrangement.spacedBy(12.dp),
                    Alignment.CenterVertically,
                ) {
                    Symbol(categoryIcon(one.icon), colors.onSurfaceVariant)
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(one.name, Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(formatMoney(one.total), style = MaterialTheme.typography.labelLarge)
                        }
                        Bar(
                            if (expense > 0) one.total.toFloat() / expense else 0f,
                            if (index == 0) colors.primary else colors.onSurfaceVariant.copy(alpha = 0.5f),
                        )
                    }
                }
            }
        }
    }
}
