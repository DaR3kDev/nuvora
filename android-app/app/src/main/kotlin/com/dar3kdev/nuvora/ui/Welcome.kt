package com.dar3kdev.nuvora.ui

import androidx.activity.compose.BackHandler
import androidx.annotation.DrawableRes
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.rules.formatMoney
import kotlinx.coroutines.launch

private class Chapter(
    val title: String,
    val detail: String,
    @DrawableRes val scene: Int,
    /** How much of the drawing the example covers. */
    val cover: Dp = 28.dp,
    val example: @Composable () -> Unit,
)

/** The month of someone, one thing at a time. */
private val chapters = listOf(
    Chapter(
        "Un cuaderno para tus cuentas",
        "Anotas tu dinero y Nuvora hace las sumas. No se conecta con tu banco ni mueve tu dinero. Mira cómo la usa ${Story.NAME}.",
        R.drawable.scene_1,
    ) { CardBox { Line("${Story.NAME} tiene en su banco", formatMoney(Story.START)) } },
    Chapter(
        "Anotas lo que gastas",
        "${Story.NAME} hizo mercado. Tocó el botón +, escribió cuánto pagó y Nuvora hizo la resta. Lo que te entra se anota igual.",
        R.drawable.scene_2,
    ) {
        CardBox {
            Line("Mercado", formatMoney(-Story.GROCERIES))
            Line("Le quedan", formatMoney(Story.START - Story.GROCERIES))
        }
    },
    Chapter(
        "Guardas para lo importante",
        "${Story.NAME} quiere visitar a su hermana. Guarda en una cajita, como en un sobre con nombre. El dinero sigue en su banco.",
        R.drawable.scene_3,
    ) { Progress("Cajita del viaje", Story.SET_ASIDE, Story.GOAL, "El pasaje cuesta ${formatMoney(Story.GOAL)}") },
    Chapter(
        "Te avisa antes de pasarte",
        "${Story.NAME} decidió cuánto gastar en mercado al mes. También puedes anotar tus deudas y lo que pagas cada mes.",
        R.drawable.scene_4,
    ) {
        Progress(
            "Para mercado este mes", Story.LIMIT, Story.LIMIT, "Le quedan ${formatMoney(Story.LIMIT - Story.GROCERIES)}",
            Story.GROCERIES.toFloat() / Story.LIMIT,
        )
    },
    Chapter(
        "Y sabes cuánto puedes gastar",
        "${Story.NAME} puede gastar esto sin tocar lo del viaje. Es el número grande que verás al abrir Nuvora.",
        R.drawable.scene_5,
        cover = 88.dp,
    ) { FreeSum() },
)

@Composable
private fun Progress(label: String, amount: Long, whole: Long, detail: String, part: Float = amount.toFloat() / whole) = CardBox {
    Line(label, formatMoney(amount))
    Column(Modifier.padding(horizontal = 16.dp, vertical = 4.dp), Arrangement.spacedBy(8.dp)) {
        Bar(part, MaterialTheme.colorScheme.primary)
        Quiet(detail)
    }
}

/**
 * What the app is for, before the first sign-in and later from the help. `onLeave` tells whether
 * they want a new account.
 */
@Composable
fun WelcomeScreen(signedIn: Boolean, onLeave: (isNew: Boolean) -> Unit) {
    val pager = rememberPagerState { chapters.size }
    val scope = rememberCoroutineScope()
    val current = pager.currentPage
    val go: (Int) -> Unit = { page -> scope.launch { pager.animateScrollToPage(page) } }
    // The button of Android goes back one part before leaving.
    BackHandler(current > 0) { go(current - 1) }
    Column(Modifier.fillMaxSize().navigationBarsPadding()) {
        HorizontalPager(pager, Modifier.weight(1f)) { Part(chapters[it]) }
        Column(
            Modifier.widthIn(max = 560.dp).align(Alignment.CenterHorizontally).padding(horizontal = Margin, vertical = 12.dp),
            Arrangement.spacedBy(12.dp),
            Alignment.CenterHorizontally,
        ) {
            val large = LocalDensity.current.fontScale > 1.3f
            if (current == chapters.lastIndex || large) Steps(current)
            if (current < chapters.lastIndex) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.weight(1f)) {
                        TextButton({ if (current > 0) go(current - 1) else onLeave(false) }) {
                            Text(if (current > 0) "Atrás" else "Omitir", color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    if (!large) Steps(current)
                    Box(Modifier.weight(if (large) 1.5f else 1f)) { MainButton("Siguiente", enabled = true) { go(current + 1) } }
                }
            } else {
                if (signedIn) MainButton("Listo", enabled = true) { onLeave(false) }
                else {
                    MainButton("Crear mi cuenta", enabled = true) { onLeave(true) }
                    SecondButton("Ya tengo cuenta", Modifier.fillMaxWidth()) { onLeave(false) }
                }
            }
        }
    }
}

@Composable
private fun Part(chapter: Chapter) = BoxWithConstraints(Modifier.fillMaxSize()) {
    // The drawing gives its place to big letters, down to where it can still be told.
    val height = maxOf(maxHeight * 0.56f, 220.dp)
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.fillMaxWidth().height(height)) {
            Image(
                painterResource(chapter.scene), null,
                Modifier.fillMaxSize().padding(horizontal = 8.dp).clip(RoundedCornerShape(bottomStart = 28.dp, bottomEnd = 28.dp)),
                Alignment.BottomCenter, ContentScale.Crop,
            )
            Surface(
                Modifier.align(Alignment.TopCenter).statusBarsPadding().padding(top = 12.dp).clearAndSetSemantics {},
                CircleShape, MaterialTheme.colorScheme.background,
            ) {
                Row(Modifier.padding(horizontal = 14.dp, vertical = 8.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
                    Logo(24.dp)
                    Text("Nuvora", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
        // The example comes out of the drawing.
        Box(Modifier.pullUp(chapter.cover).widthIn(max = 480.dp).padding(horizontal = 24.dp)) { chapter.example() }
        Column(
            Modifier.widthIn(max = 480.dp).padding(horizontal = 24.dp, vertical = 24.dp),
            Arrangement.spacedBy(8.dp),
            Alignment.CenterHorizontally,
        ) {
            Text(chapter.title, Modifier.semantics { heading() }, textAlign = TextAlign.Center, style = MaterialTheme.typography.headlineMedium)
            Text(chapter.detail, textAlign = TextAlign.Center)
        }
    }
}

/** Over what comes before, and what comes after it also goes up. */
private fun Modifier.pullUp(by: Dp) = layout { content, limits ->
    val placed = content.measure(limits)
    layout(placed.width, placed.height - by.roundToPx()) { placed.place(0, -by.roundToPx()) }
}

@Composable
private fun Steps(current: Int) = Row(
    Modifier.heightIn(min = 24.dp).semantics(mergeDescendants = true) { contentDescription = "Sección ${current + 1} de ${chapters.size}" },
    Arrangement.spacedBy(6.dp),
    Alignment.CenterVertically,
) {
    val colors = MaterialTheme.colorScheme
    for (index in chapters.indices) {
        val width by animateDpAsState(if (index == current) 24.dp else 8.dp)
        Box(Modifier.size(width, 8.dp).clip(CircleShape).background(if (index == current) colors.onBackground else colors.outline))
    }
}
