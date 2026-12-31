package com.dar3kdev.nuvora.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

/** A choice with its name under it. */
@Composable
fun Tile(label: String, selected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit, content: @Composable () -> Unit) {
    val touches = remember { MutableInteractionSource() }
    Surface(
        shape = ControlShape,
        color = MaterialTheme.colorScheme.surface,
        border = chosenBorder(selected),
        modifier = modifier.yields(touches).clip(ControlShape)
            .selectable(selected, touches, ripple(), role = Role.RadioButton, onClick = onClick),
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
fun <T> Grid(options: List<T>, columns: Int = 4, tile: @Composable (T, Modifier) -> Unit) {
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
fun IconChoices(chosen: String, icons: Map<String, SavedIcon> = categoryIcons, onChoose: (String) -> Unit) {
    val colors = MaterialTheme.colorScheme
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Quiet("Icono")
        FlowRow(
            Modifier.selectableGroup(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            for ((name, look) in icons) {
                val selected = name == chosen
                val touches = remember { MutableInteractionSource() }
                Surface(
                    shape = ControlShape,
                    color = colors.surface,
                    border = chosenBorder(selected),
                    modifier = Modifier.size(48.dp).yields(touches, to = 0.88f).clip(ControlShape)
                        .selectable(selected, touches, ripple(), role = Role.RadioButton) { onChoose(name) }
                        .semantics { contentDescription = look.label },
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Symbol(look.icon, if (selected) colors.onSurface else colors.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

/** A few that exclude each other. The mark slides to the one that is chosen. */
@Composable
fun <T> Segments(options: List<T>, chosen: T, label: (T) -> String, onChoose: (T) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val place = animateFloatAsState(options.indexOf(chosen).coerceAtLeast(0).toFloat(), settle())
    Row(
        Modifier.fillMaxWidth().height(IntrinsicSize.Min).clip(ControlShape).background(colors.surface)
            .border(1.dp, colors.outline, ControlShape)
            .drawBehind {
                val width = size.width / options.size
                val gap = 4.dp.toPx()
                drawRoundRect(
                    colors.onSurface, Offset(place.value * width + gap, gap),
                    Size(width - gap * 2, size.height - gap * 2), CornerRadius(9.dp.toPx()),
                )
            }
            .selectableGroup(),
    ) {
        for (option in options) {
            val selected = option == chosen
            val color by animateColorAsState(if (selected) colors.surface else colors.onSurface)
            Box(
                Modifier.weight(1f).fillMaxHeight().heightIn(min = 48.dp).clip(ControlShape)
                    .selectable(selected, role = Role.RadioButton) { onChoose(option) }
                    .padding(horizontal = 6.dp, vertical = 10.dp),
                Alignment.Center,
            ) {
                Text(
                    label(option), color = color, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    textAlign = TextAlign.Center, style = MaterialTheme.typography.labelLarge,
                )
            }
        }
    }
}
