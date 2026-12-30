package com.dar3kdev.nuvora.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import com.dar3kdev.nuvora.core.PocketMoveType
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

enum class Kind(val label: String) { Expense("Gasto"), Income("Ingreso"), Transfer("Transferir") }

/** What can be open over the four sections. Without an `id`, it is for a new one. */
@Serializable
sealed interface Screen {
    /** @property accountId The one that receives a new transfer. */
    @Serializable data class Movement(
        val kind: Kind = Kind.Expense,
        val id: String? = null,
        val accountId: String? = null,
    ) : Screen

    @Serializable data class Account(val id: String) : Screen
    @Serializable data class AccountEditor(val id: String? = null) : Screen
    @Serializable data class Pocket(val id: String) : Screen
    @Serializable data class PocketEditor(val id: String? = null) : Screen
    @Serializable data class PocketMove(val id: String, val type: PocketMoveType) : Screen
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

    /** After deleting what the previous screen shows. */
    fun home() = stack.clear()
}

/** Android can close the app while it is not on screen: it opens again where it was. */
private val saver = Saver<Navigator, String>(
    save = { Json.encodeToString(it.all) },
    restore = { Navigator(Json.decodeFromString<List<Opening>>(it)) },
)

@Composable
fun rememberNavigator() = rememberSaveable(saver = saver) { Navigator() }
