package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Accent
import com.dar3kdev.nuvora.HomePart
import com.dar3kdev.nuvora.IconLine
import com.dar3kdev.nuvora.LogoLook
import com.dar3kdev.nuvora.PocketLook
import com.dar3kdev.nuvora.Preferences
import com.dar3kdev.nuvora.Shortcut
import com.dar3kdev.nuvora.ThemeMode
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.Pocket
import com.dar3kdev.nuvora.core.PocketStatus
import com.dar3kdev.nuvora.lookKey

private enum class Panel(val label: String) { Look("Aspecto"), Home("Inicio"), Pockets("Cajitas"), Adding("Anotar") }

typealias Change = (Preferences.() -> Preferences) -> Unit

/** It is saved at once, and it is seen at once. */
@Composable
fun PersonalizeScreen(accounts: List<Account>, pockets: List<Pocket>, change: Change, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    val now = LocalPreferences.current
    var panel by rememberSaveable { mutableStateOf(Panel.Look) }
    Page("Personalizar", onBack) {
        Segments(Panel.entries, panel, Panel::label) { panel = it }
        when (panel) {
            Panel.Look -> LookPanel(now, change)
            Panel.Home -> HomePanel(now, change)
            Panel.Pockets -> PocketsPanel(now, pockets.filter { it.status != PocketStatus.Archived }, change, onOpen)
            Panel.Adding -> AddingPanel(now, accounts, change)
        }
        if (now != now.original()) SecondButton("Restablecer todo") { change { original() } }
        Quiet("Se guarda al momento, solo en este teléfono")
    }
}

/** A choice with its name under it. */
@Composable
private fun Tile(label: String, selected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit, content: @Composable () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Surface(
        shape = ControlShape,
        color = colors.surface,
        border = if (selected) BorderStroke(1.5.dp, colors.onSurface) else null,
        modifier = modifier.clip(ControlShape).selectable(selected, role = Role.RadioButton, onClick = onClick),
    ) {
        Column(
            Modifier.heightIn(min = 84.dp).padding(horizontal = 4.dp, vertical = 10.dp),
            Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
            Alignment.CenterHorizontally,
        ) {
            content()
            Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun <T> Grid(options: List<T>, columns: Int = 4, tile: @Composable (T, Modifier) -> Unit) {
    Column(Modifier.selectableGroup(), Arrangement.spacedBy(8.dp)) {
        for (row in options.chunked(columns)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (one in row) tile(one, Modifier.weight(1f))
                repeat(columns - row.size) { Box(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun Colors(chosen: Accent?, onChoose: (Accent) -> Unit) = Grid(Accent.entries) { one, modifier ->
    Tile(one.label, one == chosen, modifier, { onChoose(one) }) {
        Box(Modifier.size(32.dp).clip(CircleShape).background(accentColor(one)))
    }
}

@Composable
private fun LookPanel(now: Preferences, change: Change) {
    Part("Color") { Colors(now.accent) { change { copy(accent = it) } } }
    Part("Tema") {
        Segments(ThemeMode.entries, now.mode, ThemeMode::label) { change { copy(mode = it) } }
        if (now.mode != ThemeMode.Light) {
            CardBox {
                SwitchRow("Negro puro", now.pureBlack, "En pantallas OLED gasta menos batería") { change { copy(pureBlack = it) } }
            }
        }
    }
    Part("Logo") {
        Grid(LogoLook.entries) { one, modifier ->
            Tile(one.label, one == now.logo, modifier, { change { copy(logo = one) } }) {
                Image(painterResource(one.image), null, Modifier.size(44.dp).clip(RoundedCornerShape(11.dp)))
            }
        }
    }
    Part("Iconos") { Segments(IconLine.entries, now.iconLine, IconLine::label) { change { copy(iconLine = it) } } }
}

@Composable
private fun HomePanel(now: Preferences, change: Change) {
    TextField(
        "Título de Inicio", now.homeTitle, { change { copy(homeTitle = it) } }, max = 20,
        hint = "Ponle el nombre que quieras, como «Mi casa» o «Viaje 2027»",
    )
    Part("Qué muestra") {
        CardBox {
            now.homeParts.forEachIndexed { index, part ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.weight(1f)) {
                        SwitchRow(part.label, part !in now.hiddenParts) {
                            change { copy(hiddenParts = if (it) hiddenParts - part else hiddenParts + part) }
                        }
                    }
                    if (index > 0) SymbolButton(Icons.Close, "Subir ${part.label}") { change { raise(part) } }
                    else Box(Modifier.size(48.dp))
                }
            }
        }
        Quiet("La flecha sube una sección")
    }
    if (HomePart.Shortcuts !in now.hiddenParts) {
        Choices("Accesos directos", "Aparecen en el orden en que los eliges.") {
            for (one in Shortcut.entries) {
                val on = one in now.shortcuts
                FilterChip(
                    on, { change { copy(shortcuts = if (on) shortcuts - one else shortcuts + one) } }, { Text(one.label) },
                    leadingIcon = { Symbol(if (on) Icons.Check else one.icon, size = 18.dp) }, shape = ControlShape,
                )
            }
        }
    }
    Choices("Al abrir Nuvora") {
        for (one in Section.entries) Choice(one.label, one.ordinal == now.startSection) { change { copy(startSection = one.ordinal) } }
    }
    CardBox {
        SwitchRow("Ocultar valores", now.hideAmounts, "Para abrir Nuvora con gente cerca. También con el ojo de Inicio") {
            change { copy(hideAmounts = it) }
        }
    }
}

private fun Preferences.raise(part: HomePart): Preferences {
    val order = homeParts.toMutableList()
    val place = order.indexOf(part)
    if (place < 1) return this
    order.removeAt(place)
    order.add(place - 1, part)
    return copy(partOrder = order)
}

/** Every pocket together, to give each one its look without leaving. */
@Composable
private fun ColumnScope.PocketsPanel(now: Preferences, pockets: List<Pocket>, change: Change, onOpen: (Screen) -> Unit) {
    var chosenId by rememberSaveable { mutableStateOf<String?>(null) }
    val chosen = pockets.find { it.id == chosenId } ?: pockets.firstOrNull()
    if (chosen == null) {
        Empty("Todavía no tienes cajitas", "Cuando crees una, aquí le pones su color y su icono.", "Crear cajita") {
            onOpen(Screen.PocketEditor())
        }
        return
    }
    Grid(pockets, columns = 3) { one, modifier ->
        Tile(one.name, one.id == chosen.id, modifier, { chosenId = one.id }) {
            Symbol(pocketIcon(one.id), pocketColor(one.id), 28.dp)
        }
    }
    val look = now.lookOf(chosen.id)
    fun set(next: PocketLook) = change {
        copy(pocketLooks = if (next == PocketLook()) pocketLooks - lookKey(chosen.id) else pocketLooks + (lookKey(chosen.id) to next))
    }
    Part(chosen.name) {
        Colors(look.color) { set(look.copy(color = it)) }
        IconChoices(look.icon.orEmpty(), pocketIcons) { set(look.copy(icon = it)) }
        if (look != PocketLook()) SecondButton("Volver al aspecto automático") { set(PocketLook()) }
    }
}

/** How a new movement starts and ends. */
@Composable
private fun AddingPanel(now: Preferences, accounts: List<Account>, change: Change) {
    Choices("Cuenta al empezar") {
        Choice("La última que usé", accounts.none { it.id == now.usualAccountId }) { change { copy(usualAccountId = "") } }
        for (one in accounts) Choice(one.name, one.id == now.usualAccountId) { change { copy(usualAccountId = one.id) } }
    }
    Choices("Orden de las categorías") {
        Choice("Más usadas primero", !now.categoriesByName) { change { copy(categoriesByName = false) } }
        Choice("Por nombre", now.categoriesByName) { change { copy(categoriesByName = true) } }
    }
    CardBox {
        SwitchRow("Anotar varios seguidos", now.keepAdding, "Al guardar, queda listo para otro en vez de cerrarse") {
            change { copy(keepAdding = it) }
        }
    }
}

@Composable
fun pocketIcon(id: String) =
    pocketIcons[LocalPreferences.current.lookOf(id).icon]?.icon ?: Icons.Pocket

/** The one the person chose for it, or a tone of the color of the money. */
@Composable
fun pocketColor(id: String, tone: Float = 1f) =
    LocalPreferences.current.lookOf(id).color?.let { accentColor(it) }
        ?: MaterialTheme.colorScheme.primary.copy(alpha = tone)
