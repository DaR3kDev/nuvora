package com.dar3kdev.nuvora.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.PocketMoveType
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

enum class Kind(val label: String) { Expense("Gasto"), Income("Ingreso"), Transfer("Transferir") }

/** What the bar at the bottom goes to. */
enum class Section(val label: String) {
    Home("Inicio"), Movements("Movimientos"), Pockets("Cajitas"), Accounts("Cuentas"),
}

/** What can be open over the four sections. Without an `id`, it is for a new one. */
@Serializable
sealed interface Screen {
    /**
     * @property accountId The one that receives a new transfer.
     * @property amount What a new one starts with, such as what is due of a credit card.
     */
    @Serializable data class Movement(
        val kind: Kind = Kind.Expense,
        val id: String? = null,
        val accountId: String? = null,
        val amount: Long = 0,
    ) : Screen

    @Serializable data class Account(val id: String) : Screen
    @Serializable data class AccountEditor(val id: String? = null) : Screen
    @Serializable data class Pocket(val id: String) : Screen
    @Serializable data class PocketEditor(val id: String? = null) : Screen

    /** Saved with another name: `type` is where JSON says which screen it is. */
    @Serializable data class PocketMove(val id: String, @SerialName("move") val type: PocketMoveType) : Screen

    @Serializable data object Search : Screen
    @Serializable data object Categories : Screen
    @Serializable data class CategoryEditor(val id: String? = null) : Screen
    @Serializable data object RecurringList : Screen
    @Serializable data class RecurringEditor(val id: String? = null) : Screen
    @Serializable data object Budgets : Screen
    @Serializable data class BudgetEditor(val id: String? = null) : Screen
    @Serializable data object Debts : Screen
    @Serializable data class Debt(val id: String) : Screen
    @Serializable data class DebtEditor(val id: String? = null, val kind: DebtKind = DebtKind.Owe) : Screen
    @Serializable data class Payment(val debtId: String, val id: String? = null) : Screen
    @Serializable data object Salary : Screen
    @Serializable data object SalaryEditor : Screen
    @Serializable data object Compare : Screen
    @Serializable data object Help : Screen
    @Serializable data object Profile : Screen
    @Serializable data object Welcome : Screen
    @Serializable data object ProfileEditor : Screen
    @Serializable data object Password : Screen
    @Serializable data object RecoveryCode : Screen
    @Serializable data object DeleteAccount : Screen
    @Serializable data object MonthStart : Screen
    @Serializable data object Devices : Screen
    @Serializable data object Security : Screen
    @Serializable data object Personalize : Screen
    @Serializable data object Reminders : Screen
    @Serializable data object Widgets : Screen
    @Serializable data object Update : Screen
    @Serializable data object ImportData : Screen
    @Serializable data object ExportData : Screen
    @Serializable data object MonthSummary : Screen
}

/** `key` is only of this time it was open: opening a form again starts with it empty. */
@Serializable
data class Opening(val key: Int, val screen: Screen)

/** The open screens, the last one on top. Without any, the sections are seen. */
class Navigator(opened: List<Opening> = emptyList()) {
    private val stack = mutableStateListOf<Opening>().apply { addAll(opened) }
    private var lastKey = opened.maxOfOrNull(Opening::key) ?: 0
    val current: Opening? get() = stack.lastOrNull()
    val all: List<Opening> get() = stack.toList()

    fun open(screen: Screen) {
        // Two quick touches would open it twice.
        if (current?.screen != screen) stack += Opening(++lastKey, screen)
    }

    fun back() {
        stack.removeLastOrNull()
    }

    /**
     * Closes that one and none other: what it saved can end after the person left, with another screen
     * open. Then there is nothing to close. Says whether it was the one on top.
     */
    fun close(key: Int): Boolean {
        val wasOnTop = current?.key == key
        stack.removeAll { it.key == key }
        return wasOnTop
    }

    /** Goes back to what was before that one, not to it. */
    fun replace(key: Int, screen: Screen) {
        if (close(key)) open(screen)
    }

    fun home() = stack.clear()
}

/** Turning the phone draws everything again, with the same one: what is saved meanwhile still closes its form. */
class NavigatorKeeper : ViewModel() {
    var navigator: Navigator? = null
}

/** Android can also close the app while it is not on screen: it opens again where it was. */
private fun saver(keeper: NavigatorKeeper) = Saver<Navigator, String>(
    save = { Json.encodeToString(it.all) },
    restore = { text -> keeper.navigator ?: Navigator(Json.decodeFromString<List<Opening>>(text)).also { keeper.navigator = it } },
)

@Composable
fun rememberNavigator(keeper: NavigatorKeeper = viewModel()) =
    rememberSaveable(saver = saver(keeper)) { Navigator().also { keeper.navigator = it } }
