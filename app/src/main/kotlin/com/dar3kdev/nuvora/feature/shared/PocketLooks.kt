package com.dar3kdev.nuvora.feature.shared

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.Accent
import com.dar3kdev.nuvora.design.Grid
import com.dar3kdev.nuvora.design.IconChoices
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Tile
import com.dar3kdev.nuvora.design.pocketIcons
import com.dar3kdev.nuvora.platform.PocketLook
import com.dar3kdev.nuvora.platform.Preferences
import com.dar3kdev.nuvora.platform.lookKey

typealias Change = (Preferences.() -> Preferences) -> Unit

@Composable
fun Colors(chosen: Accent?, onChoose: (Accent) -> Unit) = Grid(Accent.entries) { one, modifier ->
    Tile(one.label, one == chosen, modifier, { onChoose(one) }) {
        Box(Modifier.size(32.dp).clip(CircleShape).background(accentColor(one)))
    }
}

/** The color and the icon of one pocket, only on this phone. */
@Composable
fun PocketLooks(id: String, change: Change) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    val look = LocalPreferences.current.lookOf(id)
    fun set(next: PocketLook) = change {
        copy(pocketLooks = if (next == PocketLook()) pocketLooks - lookKey(id) else pocketLooks + (lookKey(id) to next))
    }
    Colors(look.color) { set(look.copy(color = it)) }
    IconChoices(look.icon.orEmpty(), pocketIcons) { set(look.copy(icon = it)) }
    if (look != PocketLook()) SecondButton("Volver al aspecto automático") { set(PocketLook()) }
}

/** The one the person chose for it, if they did. */
@Composable
fun chosenIcon(id: String): Int? = pocketIcons[LocalPreferences.current.lookOf(id).icon]?.icon

/** The one the person chose for it, or a tone of the color of the money. */
@Composable
fun pocketColor(id: String, tone: Float = 1f) =
    LocalPreferences.current.lookOf(id).color?.let { accentColor(it) }
        ?: MaterialTheme.colorScheme.primary.copy(alpha = tone)
