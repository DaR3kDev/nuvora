package com.dar3kdev.nuvora.design

import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import com.dar3kdev.nuvora.R

/** What each account keeps is one of these names: a drawing can change, but its name stays. */
enum class Drawing(val label: String, @DrawableRes val image: Int) {
    Rabbit("Conejo", R.drawable.avatar_rabbit), Deer("Venado", R.drawable.avatar_deer),
    Cat("Gato", R.drawable.avatar_cat), Dog("Perro", R.drawable.avatar_dog), Fox("Zorro", R.drawable.avatar_fox),
    Bear("Oso", R.drawable.avatar_bear), Owl("Búho", R.drawable.avatar_owl), Frog("Rana", R.drawable.avatar_frog),
    Penguin("Pingüino", R.drawable.avatar_penguin),
    Mountain("Montaña", R.drawable.avatar_mountain), Sunset("Atardecer", R.drawable.avatar_sunset),
    Beach("Playa", R.drawable.avatar_beach), Night("Noche", R.drawable.avatar_night),
    Forest("Bosque", R.drawable.avatar_forest),
    Plant("Planta", R.drawable.avatar_plant), Rocket("Cohete", R.drawable.avatar_rocket),
    Bike("Bicicleta", R.drawable.avatar_bike), Ball("Balón", R.drawable.avatar_ball),
    Music("Música", R.drawable.avatar_music), Coffee("Café", R.drawable.avatar_coffee),
    Star("Estrella", R.drawable.avatar_star), Camera("Cámara", R.drawable.avatar_camera),
    Book("Libro", R.drawable.avatar_book), Balloon("Globo", R.drawable.avatar_balloon);

    /** How the account keeps it, so it is the same on every device. */
    val saved: String get() = "symbol:${name.lowercase()}"

    companion object {
        /** Nothing for the initial of the name. */
        fun of(image: String?) = entries.find { it.saved == image }
    }
}

val drawingGroups = listOf(
    "Animales" to Drawing.entries.subList(0, 9),
    "Paisajes" to Drawing.entries.subList(9, 14),
    "Objetos" to Drawing.entries.subList(14, Drawing.entries.size),
)

@Composable
fun Avatar(name: String, image: String?, size: Dp) {
    val drawing = Drawing.of(image)
    if (drawing != null) {
        Image(painterResource(drawing.image), null, Modifier.size(size).clip(CircleShape))
        return
    }
    val colors = MaterialTheme.colorScheme
    Box(Modifier.size(size).clip(CircleShape).background(colors.primary.copy(alpha = 0.16f)), Alignment.Center) {
        // The circle does not grow with the text of the phone.
        val letter = with(LocalDensity.current) { (size * 0.42f).toSp() }
        Text(name.trim().take(1).uppercase(), color = colors.primary, fontSize = letter, lineHeight = letter, fontWeight = FontWeight.Medium)
    }
}
