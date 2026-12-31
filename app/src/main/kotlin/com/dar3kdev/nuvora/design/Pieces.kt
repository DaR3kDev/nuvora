package com.dar3kdev.nuvora.design

import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.rules.formatMoney
import kotlin.math.sin

val CardShape = RoundedCornerShape(16.dp)
val ControlShape = RoundedCornerShape(12.dp)

/** Of the page. */
val Margin = 20.dp

/** The surface that holds what belongs together. */
@Composable
fun CardBox(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    Surface(modifier.fillMaxWidth(), shape = CardShape, color = MaterialTheme.colorScheme.surface) {
        Column(Modifier.padding(vertical = 4.dp), content = content)
    }
}

@Composable
fun Quiet(text: String, modifier: Modifier = Modifier) = Text(
    text,
    modifier,
    color = MaterialTheme.colorScheme.onSurfaceVariant,
    style = MaterialTheme.typography.bodyMedium,
)

@Composable
fun PageTitle(text: String, modifier: Modifier = Modifier) = Text(
    text,
    modifier.semantics { heading() },
    maxLines = 1,
    overflow = TextOverflow.Ellipsis,
    style = MaterialTheme.typography.headlineMedium,
)

@Composable
fun Title(text: String, modifier: Modifier = Modifier) =
    Text(text, modifier.semantics { heading() }, style = MaterialTheme.typography.titleMedium)

/** Its size on screen, for who cannot see it, is said by what is around it. */
@Composable
fun Symbol(@DrawableRes icon: Int, color: Color = MaterialTheme.colorScheme.onSurface, size: Dp = 22.dp) =
    Icon(painterResource(icon), contentDescription = null, Modifier.size(size), tint = color)

@Composable
fun SymbolButton(
    @DrawableRes icon: Int,
    label: String,
    enabled: Boolean = true,
    color: Color = Color.Unspecified,
    size: Dp = 22.dp,
    onClick: () -> Unit,
) =
    IconButton(onClick = onClick, enabled = enabled) {
        Icon(
            painterResource(icon), contentDescription = label, Modifier.size(size),
            tint = if (color == Color.Unspecified) LocalContentColor.current else color,
        )
    }

/** Ink on paper. The color is left for the money. */
@Composable
fun MainButton(label: String, enabled: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val touches = remember { MutableInteractionSource() }
    Button(
        onClick = onClick,
        interactionSource = touches,
        enabled = enabled,
        shape = ControlShape,
        colors = ButtonDefaults.buttonColors(
            containerColor = MaterialTheme.colorScheme.onBackground,
            contentColor = MaterialTheme.colorScheme.background,
        ),
        modifier = modifier.yields(touches).fillMaxWidth().heightIn(min = 48.dp),
    ) { Text(label, style = MaterialTheme.typography.labelLarge) }
}

@Composable
fun SecondButton(label: String, modifier: Modifier = Modifier, enabled: Boolean = true, onClick: () -> Unit) {
    val touches = remember { MutableInteractionSource() }
    Button(
        onClick = onClick,
        interactionSource = touches,
        enabled = enabled,
        shape = ControlShape,
        colors = ButtonDefaults.buttonColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant,
            contentColor = MaterialTheme.colorScheme.onSurface,
        ),
        modifier = modifier.yields(touches).heightIn(min = 48.dp),
    ) { Text(label, style = MaterialTheme.typography.labelLarge) }
}

/** Read aloud as soon as it shows. */
@Composable
fun ErrorText(message: String, modifier: Modifier = Modifier) = Text(
    message,
    modifier.semantics { liveRegion = LiveRegionMode.Polite },
    color = MaterialTheme.colorScheme.error,
)

/** Around the one that is chosen, and nothing around the others. */
@Composable
internal fun chosenBorder(selected: Boolean): BorderStroke {
    val color by animateColorAsState(if (selected) MaterialTheme.colorScheme.onSurface else Color.Transparent)
    return BorderStroke(1.5.dp, color)
}

/** One of several, of which only one is chosen. */
@Composable
fun Choice(label: String, selected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val touches = remember { MutableInteractionSource() }
    Surface(
        shape = ControlShape,
        color = MaterialTheme.colorScheme.surface,
        border = chosenBorder(selected),
        modifier = modifier
            .yields(touches)
            .clip(ControlShape)
            .selectable(selected, touches, ripple(), role = Role.RadioButton, onClick = onClick),
    ) {
        Text(
            label,
            Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

/** A row of a list: what it is, something about it, and its money at the end. */
@Composable
fun MoneyRow(
    title: String,
    amount: String?,
    modifier: Modifier = Modifier,
    detail: String? = null,
    @DrawableRes icon: Int? = null,
    /** Links it to its part of a bar. */
    mark: Color? = null,
    amountColor: Color = MaterialTheme.colorScheme.onSurface,
    onClick: (() -> Unit)? = null,
) {
    Row(
        modifier.fillMaxWidth()
            .then(if (onClick == null) Modifier else Modifier.clickable(role = Role.Button, onClick = onClick))
            .heightIn(min = 56.dp)
            .padding(horizontal = 16.dp, vertical = 8.dp),
        Arrangement.spacedBy(12.dp),
        Alignment.CenterVertically,
    ) {
        if (icon != null) Symbol(icon, MaterialTheme.colorScheme.onSurfaceVariant)
        if (mark != null) Box(Modifier.size(10.dp).clip(RoundedCornerShape(3.dp)).background(mark))
        Column(Modifier.weight(1f)) {
            Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (detail != null) Quiet(detail)
        }
        if (amount != null) {
            Text(amount, color = amountColor, maxLines = 1, style = MaterialTheme.typography.labelLarge)
        }
    }
}

/** What it is and its value, one at each end. */
@Composable
fun Line(label: String, value: String, color: Color = MaterialTheme.colorScheme.onSurface) {
    Row(
        Modifier.heightIn(min = 40.dp).padding(horizontal = 16.dp, vertical = 4.dp),
        Arrangement.spacedBy(12.dp),
        Alignment.CenterVertically,
    ) {
        Text(label, Modifier.weight(1f), color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, color = color)
    }
}

/** What takes a while. */
@Composable
fun Loading(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().padding(vertical = 96.dp), Alignment.Center) {
        val clock = rememberClock()
        val light = LocalAmbience.current
        val ground = MaterialTheme.colorScheme.outline
        // Jumps where it is until there is something to see.
        Canvas(Modifier.size(96.dp, 72.dp).semantics { contentDescription = "Cargando" }) {
            at(size.width / 2, size.height - 6.dp.toPx(), density) {
                line("M-40 3 H40", ground, 4f)
                val hop = clock.floatValue % 0.75f / 0.75f
                rabbit(0f, 0f, RabbitPose(clock.floatValue, ((hop - 0.2f) / 0.7f).coerceIn(0f, 1f), 22f, hop < 0.2f), 1.3f, light::over)
            }
        }
    }
}

/** The shape of what is about to come, for the first time that there is nothing to show. */
@Composable
fun Skeleton() {
    val clock = rememberClock()
    val color = MaterialTheme.colorScheme.surface
    Column(Modifier.semantics { contentDescription = "Cargando" }, Arrangement.spacedBy(24.dp)) {
        for ((index, height) in listOf(168.dp, 88.dp, 208.dp).withIndex()) {
            Box(
                Modifier.fillMaxWidth().height(height)
                    // One after the other, like the wind over the grass.
                    .graphicsLayer { alpha = 0.7f + 0.3f * sin(clock.floatValue * 3 - index * 0.8f) }
                    .clip(CardShape).background(color),
            )
        }
    }
}

@Composable
fun SwitchRow(label: String, on: Boolean, detail: String? = null, enabled: Boolean = true, onChange: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth()
            .toggleable(on, enabled = enabled, role = Role.Switch, onValueChange = onChange)
            .heightIn(min = 56.dp)
            .padding(horizontal = 16.dp, vertical = 8.dp),
        Arrangement.spacedBy(12.dp),
        Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label)
            if (detail != null) Quiet(detail)
        }
        Switch(on, onCheckedChange = null, enabled = enabled)
    }
}

/** What is less used, folded under its name. */
@Composable
fun Folded(title: String, detail: String? = null, open: Boolean = false, content: @Composable ColumnScope.() -> Unit) {
    var open by rememberSaveable { mutableStateOf(open) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Row(
            Modifier.fillMaxWidth().clip(ControlShape)
                .clickable(role = Role.Button, onClickLabel = if (open) "Cerrar" else "Abrir") { open = !open }
                .heightIn(min = 48.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Title(title)
                if (detail != null) Quiet(detail)
            }
            Symbol(if (open) Icons.Close else Icons.Open, MaterialTheme.colorScheme.onSurfaceVariant)
        }
        AnimatedVisibility(open) { Column(verticalArrangement = Arrangement.spacedBy(16.dp), content = content) }
    }
}

/** A bar that fills from 0 to 1. What it measures is always written next to it. */
@Composable
fun Bar(part: Float, color: Color, modifier: Modifier = Modifier, track: Color = MaterialTheme.colorScheme.surfaceVariant) {
    val shape = RoundedCornerShape(3.dp)
    // It fills once, not each time it comes back into sight.
    var isSeen by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(Unit) { isSeen = true }
    val level by animateFloatAsState(if (isSeen) part.coerceIn(0f, 1f) else 0f, tween(600))
    Box(modifier.fillMaxWidth().height(6.dp).clip(shape).background(track)) {
        Box(Modifier.fillMaxWidth(level).height(6.dp).clip(shape).background(color))
    }
}

/** A large amount with what it is. */
@Composable
fun Total(label: String, amount: Long, detail: String? = null) {
    val colors = MaterialTheme.colorScheme
    Column {
        Text(label, color = colors.onSurfaceVariant)
        Text(
            formatMoney(amount),
            color = if (amount < 0) colors.error else colors.onBackground,
            style = MaterialTheme.typography.displaySmall,
        )
        if (detail != null) Quiet(detail)
    }
}

@Composable
fun MonthPicker(month: Month, enabled: Boolean, onMonth: (Month) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Title(month.title)
            month.range?.let { Quiet(it) }
        }
        SymbolButton(Icons.Before, "Mes anterior", enabled) { onMonth(month.shift(-1)) }
        SymbolButton(Icons.After, "Mes siguiente", enabled) { onMonth(month.shift(1)) }
    }
}

/** From a tablet on. A phone on its side is as wide, but shorter. */
val DpSize.isRoomy: Boolean get() = width >= 720.dp && height >= 480.dp

/** What to say when there is nothing yet, and how to start. `picture` is what will be here. */
@Composable
fun Empty(
    title: String,
    detail: String,
    action: String? = null,
    picture: (@Composable () -> Unit)? = null,
    onAction: () -> Unit = {},
) {
    Column(Modifier.widthIn(max = 600.dp).fillMaxWidth().padding(vertical = if (picture == null) 24.dp else 8.dp), Arrangement.spacedBy(8.dp)) {
        Box(Modifier.padding(bottom = 8.dp)) { if (picture != null) picture() else RabbitFace(Mood.Waiting, 72.dp) }
        Title(title)
        Text(detail, color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (action != null) SecondButton(action, Modifier.padding(top = 8.dp), onClick = onAction)
    }
}

/** Asks before doing what cannot be undone. */
@Composable
fun Confirm(title: String, detail: String?, action: String, onDismiss: () -> Unit, onConfirm: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = MaterialTheme.colorScheme.surface,
        icon = { RabbitFace(Mood.Waiting, 64.dp) },
        title = { Text(title, style = MaterialTheme.typography.titleLarge) },
        text = detail?.let { { Text(it) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancelar") } },
        confirmButton = {
            TextButton(
                onClick = {
                    onDismiss()
                    onConfirm()
                },
                colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error),
            ) { Text(action) }
        },
    )
}
