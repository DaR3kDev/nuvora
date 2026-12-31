package com.dar3kdev.nuvora.feature.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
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
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.Avatar
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.CardShape
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.ControlShape
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.Grid
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Segments
import com.dar3kdev.nuvora.design.SwitchRow
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.Tile
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.feature.shared.Change
import com.dar3kdev.nuvora.feature.shared.Colors
import com.dar3kdev.nuvora.feature.shared.LocalPreferences
import com.dar3kdev.nuvora.feature.shared.Logo
import com.dar3kdev.nuvora.feature.shared.PocketBox
import com.dar3kdev.nuvora.feature.shared.PocketLooks
import com.dar3kdev.nuvora.feature.shared.byBalance
import com.dar3kdev.nuvora.feature.shared.icon
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.pocketColor
import com.dar3kdev.nuvora.feature.shared.toneAt
import com.dar3kdev.nuvora.feature.shared.toneOf
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.Section
import com.dar3kdev.nuvora.platform.HomePart
import com.dar3kdev.nuvora.platform.IconLine
import com.dar3kdev.nuvora.platform.LogoLook
import com.dar3kdev.nuvora.platform.Preferences
import com.dar3kdev.nuvora.platform.Shortcut
import com.dar3kdev.nuvora.platform.ThemeMode

private enum class Panel(val label: String) { Look("Aspecto"), Home("Inicio"), Pockets("Cajitas"), Adding("Anotar") }

/** It is saved at once, and it is seen at once. */
@Composable
fun PersonalizeScreen(
    accounts: List<Account>,
    pockets: List<Pocket>,
    change: Change,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
    /** What the preview shows. */
    user: User? = null,
    available: Long = 0,
    onReset: () -> Unit = { change { original() } },
) {
    val now = LocalPreferences.current
    var panel by rememberSaveable { mutableStateOf(Panel.Look) }
    Page("Personalizar", onBack) {
        Segments(Panel.entries, panel, Panel::label) { panel = it }
        if (panel == Panel.Look || panel == Panel.Home) HomePreview(user, available, pockets)
        when (panel) {
            Panel.Look -> LookPanel(now, change)
            Panel.Home -> HomePanel(now, change)
            Panel.Pockets -> PocketsPanel(now, pockets.filter { it.status != PocketStatus.Archived }, change, onOpen)
            Panel.Adding -> AddingPanel(now, accounts, change)
        }
        if (now != now.original()) SecondButton("Restablecer todo", onClick = onReset)
        Quiet("Se guarda al momento, solo en este teléfono")
    }
}

/** The first screen of the person, smaller, with what is being chosen. */
@Composable
private fun HomePreview(user: User?, available: Long, pockets: List<Pocket>) {
    val now = LocalPreferences.current
    val colors = MaterialTheme.colorScheme
    val title = now.homeTitle.ifBlank { "Nuvora" }
    Surface(
        Modifier.fillMaxWidth().clearAndSetSemantics { contentDescription = "Así se ve Inicio: $title" },
        CardShape, colors.background, border = BorderStroke(1.dp, colors.outline),
    ) {
        Column(Modifier.padding(16.dp), Arrangement.spacedBy(12.dp)) {
            Row(Modifier, Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
                Logo(24.dp)
                Text(title, Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.labelLarge)
                Avatar(user?.name ?: "N", user?.image, 28.dp)
            }
            Column {
                Quiet("Libre para gastar")
                Text(money(available), maxLines = 1, style = MaterialTheme.typography.headlineMedium)
            }
            Row(Modifier.fillMaxWidth().height(20.dp), Arrangement.spacedBy(4.dp)) {
                val shape = RoundedCornerShape(6.dp)
                Box(Modifier.weight(maxOf(available, 1).toFloat()).fillMaxHeight().clip(shape).background(colors.primary))
                byBalance(pockets).forEachIndexed { index, one ->
                    if (one.balance > 0) {
                        Box(Modifier.weight(one.balance.toFloat()).fillMaxHeight().clip(shape).background(pocketColor(one.id, toneAt(index))))
                    }
                }
            }
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                for (part in now.homeParts - now.hiddenParts) {
                    Surface(Modifier.fillMaxWidth(), RoundedCornerShape(8.dp), colors.surface) {
                        Quiet(part.label, Modifier.padding(horizontal = 12.dp, vertical = 6.dp))
                    }
                }
            }
        }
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
                    if (index > 0) SymbolButton(Icons.Up, "Subir ${part.label}") { change { raise(part) } }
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
            PocketBox(one.id, one.balance, one.goalAmount, toneOf(one.id, pockets), 88.dp, Modifier.padding(horizontal = 8.dp))
        }
    }
    Part(chosen.name) { PocketLooks(chosen.id, change) }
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
