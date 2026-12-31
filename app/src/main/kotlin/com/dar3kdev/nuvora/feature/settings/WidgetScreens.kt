package com.dar3kdev.nuvora.feature.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SwitchRow
import com.dar3kdev.nuvora.design.colorsOf
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.feature.shared.LocalPreferences
import com.dar3kdev.nuvora.widgets.Topic
import com.dar3kdev.nuvora.widgets.WidgetColors
import com.dar3kdev.nuvora.widgets.WidgetContent
import com.dar3kdev.nuvora.widgets.WidgetSettings

@Composable
fun WidgetsScreen(
    settings: WidgetSettings,
    pockets: List<Pocket>,
    contents: Map<Topic, WidgetContent>,
    onChange: (WidgetSettings) -> Unit,
    onBack: () -> Unit,
) {
    fun <T> Set<T>.with(one: T, on: Boolean) = if (on) this + one else this - one
    Page("Widgets", onBack) {
        Quiet(
            "Elige qué datos pueden salir en la pantalla de inicio de tu teléfono. Quien la vea podrá leerlos sin abrir " +
                "Nuvora, aunque tengas activado el bloqueo. Si ocultas los valores en Personalizar, aquí tampoco se ven.",
        )
        CardBox {
            for (topic in Topic.entries) {
                SwitchRow(topic.label, topic in settings.shown, topic.detail) { onChange(settings.copy(shown = settings.shown.with(topic, it))) }
            }
        }
        if (Topic.Favorites in settings.shown) {
            Part("Tus cajitas favoritas") {
                val open = pockets.filter { it.status != PocketStatus.Archived }
                if (open.isEmpty()) Quiet("Cuando crees una cajita, podrás elegirla aquí.")
                else CardBox {
                    for (one in open) {
                        SwitchRow(one.name, one.id in settings.favorites) {
                            onChange(settings.copy(favorites = settings.favorites.with(one.id, it)))
                        }
                    }
                }
            }
        }
        val seen = Topic.entries.filter { it in settings.shown }.mapNotNull(contents::get)
        if (seen.isNotEmpty()) {
            Part("Así se ven") {
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) { for (one in seen) WidgetPreview(one) }
            }
        }
        Quiet(
            "Para poner un widget, mantén presionada la pantalla de inicio y busca Nuvora en Widgets. Al tocarlo se abre esa " +
                "parte de la app, y si lo mantienes presionado puedes cambiarle el tamaño. Se actualizan cuando usas Nuvora.",
        )
    }
}

@Composable
private fun Written(text: String, size: TextUnit, color: Color, modifier: Modifier = Modifier, medium: Boolean = false, lines: Int = 1) = Text(
    text, modifier, color, fontSize = size, lineHeight = size * 1.35f, maxLines = lines, overflow = TextOverflow.Ellipsis,
    fontWeight = if (medium) FontWeight.Medium else FontWeight.Normal,
)

/** Same sizes as in `widgets/Widgets.kt`, which only the phone can draw: change both. */
@Composable
private fun WidgetPreview(content: WidgetContent) {
    val (color, over) = colorsOf(LocalPreferences.current.accent, isDark = true)
    val empty = content.amount == null && content.lines.isEmpty()
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(WidgetColors.surface).padding(horizontal = 16.dp, vertical = 12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Written(content.title, 14.sp, if (empty) WidgetColors.secondary else WidgetColors.text)
                Written(content.note, if (empty) 16.sp else 12.sp, if (empty) WidgetColors.text else WidgetColors.secondary, lines = if (empty) 3 else 1)
            }
            if (content.canAdd) {
                Box(Modifier.size(48.dp).clip(RoundedCornerShape(16.dp)).background(color), Alignment.Center) { Written("+", 24.sp, over) }
            }
        }
        if (content.amount != null) Written(content.amount, if (content.amount.length > 13) 22.sp else 28.sp, WidgetColors.text, medium = true)
        if (content.share != null) {
            Filled(content.share.part, color, 8.dp, Modifier.padding(top = 8.dp))
            Written(content.share.text, 12.sp, WidgetColors.secondary, Modifier.padding(top = 4.dp))
        }
        for (line in content.lines) {
            val warning = if (line.warns) WidgetColors.warning else null
            Row(Modifier.padding(top = 12.dp), Arrangement.spacedBy(8.dp)) {
                Written(line.name, 14.sp, WidgetColors.text, Modifier.weight(1f))
                Written(line.detail, 14.sp, WidgetColors.text, medium = true)
            }
            if (line.part != null) Filled(line.part, warning ?: color, 4.dp, Modifier.padding(top = 4.dp))
            if (line.hint != null) Written(line.hint, 12.sp, warning ?: WidgetColors.secondary)
        }
    }
}

@Composable
private fun Filled(part: Float, color: Color, height: Dp, modifier: Modifier) =
    Box(modifier.fillMaxWidth().height(height).clip(CircleShape).background(WidgetColors.track)) {
        Box(Modifier.fillMaxWidth(part).fillMaxHeight().clip(CircleShape).background(color))
    }
