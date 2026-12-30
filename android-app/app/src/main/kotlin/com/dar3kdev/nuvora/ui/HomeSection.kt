package com.dar3kdev.nuvora.ui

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
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.HomePart
import com.dar3kdev.nuvora.Preferences
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.core.CategoryTotal
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.Pocket
import com.dar3kdev.nuvora.core.Summary
import com.dar3kdev.nuvora.core.User
import com.dar3kdev.nuvora.rules.formatDay
import java.time.LocalDate

fun LazyListScope.home(
    state: State,
    book: Book,
    onOpen: (Screen) -> Unit,
    onMonth: (Month?) -> Unit,
    onHide: () -> Unit,
    waiting: WaitingActions,
    preferences: Preferences,
    extras: HomeExtras,
) {
    item("header") { Header(state.user, preferences, onOpen, onHide) }
    offline(state, waiting)
    if (extras.newVersion != null) item("version") { UpdateNotice(extras.newVersion, extras.onVersionLater, onOpen) }
    if (extras.guide || book.accounts.isEmpty()) {
        item("start") { FirstSteps(book, extras.onGuideHidden, onOpen) }
        if (book.accounts.isEmpty()) return
    }
    if (extras.offersReminders) item("reminders") { ReminderOffer(extras.onReminders) }
    if (extras.closed != null) item("closed") { ClosedMonth(extras.closed, extras.onClosedSeen, onOpen) }
    item("balance") { Balance(book.summary, book.pockets) { onOpen(Screen.Pocket(it)) } }
    item("month") {
        MonthTotals(book.month, book.summary.income, book.summary.expense, state.loading, onMonth)
    }
    for (part in preferences.homeParts) {
        if (part !in preferences.hiddenParts) part(part, state, book, onOpen, preferences, extras)
    }
    if (book.movements.isEmpty()) {
        item("empty") {
            Empty("Sin movimientos este mes", "Cuando registres un ingreso o un gasto, verás aquí el resumen.")
        }
    }
}

private fun LazyListScope.part(
    part: HomePart,
    state: State,
    book: Book,
    onOpen: (Screen) -> Unit,
    preferences: Preferences,
    extras: HomeExtras,
) {
    when (part) {
        HomePart.Streak -> if (extras.streak != null && !extras.guide) {
            item(part) { StreakCard(extras.streak, !state.saving, extras.onQuietDay) }
        }
        HomePart.Shortcuts -> if (preferences.shortcuts.isNotEmpty()) {
            item(part) { Shortcuts(preferences.shortcuts, onOpen) }
        }
        HomePart.Salary -> if (extras.salary != null) item(part) { HomeSalary(extras.salary, onOpen) }
        HomePart.Budgets -> if (!extras.budgets.isNullOrEmpty()) {
            item(part) { HomeBudgets(extras.budgets, book.month, onOpen) }
        }
        HomePart.Categories -> if (book.summary.expensesByCategory.isNotEmpty()) {
            item(part) { Categories(book.summary.expensesByCategory, book.summary.expense, onOpen) }
        }
        HomePart.Recent -> if (book.movements.isNotEmpty()) {
            item(part) {
                val today = "${LocalDate.now()}"
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Title("Últimos movimientos")
                    CardBox {
                        for (one in book.movements.take(5)) MovementRow(one, formatDay(one.date, today), onOpen)
                    }
                }
            }
        }
    }
}

@Composable
private fun Header(user: User?, preferences: Preferences, onOpen: (Screen) -> Unit, onHide: () -> Unit) {
    Row(Modifier.heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
        Logo(32.dp)
        PageTitle(preferences.homeTitle.ifBlank { "Nuvora" }, Modifier.weight(1f).padding(start = 12.dp))
        val hidden = preferences.hideAmounts
        SymbolButton(if (hidden) Icons.Hide else Icons.Show, if (hidden) "Mostrar valores" else "Ocultar valores", onClick = onHide)
        IconButton({ onOpen(Screen.Profile) }, Modifier.semantics { contentDescription = "Perfil" }) {
            Avatar(user?.name ?: "N", user?.image, 36.dp)
        }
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
                money(summary.available),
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
                if (summary.available > 0) Block(summary.available, colors.primary)
                own.forEachIndexed { index, pocket -> Block(pocket.balance, pocketColor(pocket.id, toneAt(index))) }
            }
            own.forEachIndexed { index, pocket ->
                val mark = pocketColor(pocket.id, toneAt(index))
                MoneyRow(pocket.name, money(pocket.balance), mark = mark) { onPocket(pocket.id) }
            }
            Row(Modifier.heightIn(min = 44.dp).padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Total en tus cuentas", Modifier.weight(1f), color = colors.onSurfaceVariant)
                Text(money(summary.balance), color = colors.onSurfaceVariant)
            }
        }
    }
}

private fun toneAt(index: Int) = maxOf(0.2f, 0.7f - index * 0.12f)

@Composable
private fun RowScope.Block(amount: Long, color: Color) = Box(
    Modifier.weight(amount.toFloat()).fillMaxSize().clip(RoundedCornerShape(6.dp))
        .background(color),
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
                if (left >= 0) "Entraron ${money(left)} más de lo que salió"
                else "Salieron ${money(-left)} más de lo que entró",
            )
        }
    }
}

@Composable
private fun Figure(label: String, amount: Long, modifier: Modifier = Modifier) {
    Column(modifier.semantics(mergeDescendants = true) {}) {
        Quiet(label)
        Text(money(amount), style = MaterialTheme.typography.titleLarge)
    }
}

@Composable
private fun Categories(totals: List<CategoryTotal>, expense: Long, onOpen: (Screen) -> Unit) {
    val colors = MaterialTheme.colorScheme
    Part("En qué gastaste", "Comparar", { onOpen(Screen.Compare) }) {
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
                            Text(money(one.total), style = MaterialTheme.typography.labelLarge)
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
