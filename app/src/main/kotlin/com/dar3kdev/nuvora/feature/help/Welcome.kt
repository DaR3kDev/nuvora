package com.dar3kdev.nuvora.feature.help

import android.animation.ValueAnimator
import androidx.activity.compose.BackHandler
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.scrollable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.PagerDefaults
import androidx.compose.foundation.pager.PagerState
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.Bar
import com.dar3kdev.nuvora.design.DayClock
import com.dar3kdev.nuvora.design.DaySchedule
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.LAND
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.Margin
import com.dar3kdev.nuvora.design.OverSky
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.StatusBarInk
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.design.UnderSky
import com.dar3kdev.nuvora.design.Walker
import com.dar3kdev.nuvora.design.World
import com.dar3kdev.nuvora.design.isRoomy
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.feature.shared.CountedMoney
import com.dar3kdev.nuvora.feature.shared.LocalPreferences
import com.dar3kdev.nuvora.feature.shared.isDark
import kotlin.math.round
import kotlinx.coroutines.launch

/** How long an hour of the story takes to get to the next, when it is the button that asks. */
private const val JOURNEY_MS = 1_100

/** Between two of these minutes the colors do not change, so few of them are made. */
private const val STEP = 4f

/**
 * What the app is for, before the first sign-in and later from the help: a day of someone, from dawn
 * to night, in which each decision changes the number over the sky. `onLeave` tells whether they want
 * a new account.
 */
@Composable
fun WelcomeScreen(signedIn: Boolean, onLeave: (isNew: Boolean) -> Unit) {
    val pager = rememberPagerState { chapters.size }
    val scope = rememberCoroutineScope()
    val journey = tween<Float>(JOURNEY_MS, easing = FastOutSlowInEasing)
    val go: (Int) -> Unit = { page -> scope.launch { pager.animateScrollToPage(page, animationSpec = journey) } }
    // The button of Android goes back one part before leaving.
    BackHandler(pager.currentPage > 0) { go(pager.currentPage - 1) }

    // The hour is the one of the story, and it follows the finger.
    val clock = remember { DayClock(DaySchedule(), chapters[pager.currentPage].minute.toFloat()) }
    LaunchedEffect(Unit) {
        snapshotFlow { round(between(pager.at()) { it.minute.toFloat() } / STEP) * STEP }.collect { clock.minute = it }
    }
    val preferences = LocalPreferences.current
    // It is not the money of the person: there is nothing to hide.
    CompositionLocalProvider(LocalPreferences provides preferences.copy(hideAmounts = false)) {
        UnderSky(clock, isDark(preferences.mode)) {
            StatusBarInk(overSky = true)
            val edges = WindowInsets.safeDrawing
            val window = LocalWindowInfo.current.containerDpSize
            val sky = @Composable { zoom: Float, modifier: Modifier ->
                Sky(pager, zoom, onBack = { go(pager.currentPage - 1) }, onSkip = { onLeave(false) }, modifier)
            }
            val rest = @Composable { withMoney: Boolean, modifier: Modifier ->
                Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
                    HorizontalPager(pager, Modifier.weight(1f), beyondViewportPageCount = 1) { page -> Telling(page, withMoney) }
                    Answers(chapters[pager.currentPage].next, signedIn, { go(pager.currentPage + 1) }, onLeave)
                }
            }
            if (window.width > window.height && window.height < 480.dp) {
                Row(Modifier.fillMaxSize()) {
                    sky(1f, Modifier.weight(1f).fillMaxHeight())
                    rest(true, Modifier.weight(1f).windowInsetsPadding(edges.only(WindowInsetsSides.Vertical + WindowInsetsSides.End)))
                }
            } else {
                // Without room for all, the money goes up with the text.
                val isShort = window.height / LocalDensity.current.fontScale < 680.dp
                Column(Modifier.fillMaxSize()) {
                    sky(if (window.isRoomy) 1.9f else if (isShort) 0.8f else 1.35f, Modifier.fillMaxWidth())
                    if (!isShort) {
                        Money(chapters[pager.currentPage], Modifier.align(Alignment.CenterHorizontally).swipes(pager).padding(top = 16.dp))
                    }
                    rest(isShort, Modifier.weight(1f).windowInsetsPadding(edges.only(WindowInsetsSides.Bottom + WindowInsetsSides.Horizontal)))
                }
            }
        }
    }
}

private fun PagerState.at() = currentPage + currentPageOffsetFraction

/** What is outside of the pages takes them from one to the other too. */
@Composable
private fun Modifier.swipes(pager: PagerState) =
    scrollable(pager, Orientation.Horizontal, reverseDirection = true, flingBehavior = PagerDefaults.flingBehavior(pager))

@Composable
private fun Sky(pager: PagerState, zoom: Float, onBack: () -> Unit, onSkip: () -> Unit, modifier: Modifier) {
    val density = LocalDensity.current.density
    val current = pager.currentPage
    val chapter = chapters[current]
    var width by remember { mutableFloatStateOf(0f) }
    Box(modifier.clipToBounds().swipes(pager).onSizeChanged { width = it.width / (density * zoom) }, propagateMinConstraints = true) {
        if (width > 0) {
            fun spot(of: Chapter) = (of.place + of.spot) * width
            val rabbit = remember(width) { Walker(spot(chapter)) }
            LaunchedEffect(rabbit, chapter) {
                if (!ValueAnimator.areAnimatorsEnabled()) return@LaunchedEffect rabbit.put(spot(chapter))
                rabbit.go(spot(chapter))
                // It is glad of what was put aside.
                if (chapter.reach != null) rabbit.jump()
            }
            World(
                rabbit,
                Modifier.matchParentSize().pointerInput(rabbit) {
                    detectTapGestures { rabbit.touch(between(pager.at()) { it.place } * width + it.x / (density * zoom)) }
                },
                place = { between(pager.at()) { it.place } }, zoom = zoom,
            )
        }
        OverSky {
            val colors = MaterialTheme.colorScheme
            Column(
                Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Start))
                    .padding(bottom = LAND * zoom),
            ) {
                Row(Modifier.fillMaxWidth().heightIn(min = 56.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (current > 0) SymbolButton(Icons.Back, "Atrás", onClick = onBack)
                    Text(
                        chapter.hour, Modifier.weight(1f).padding(start = if (current > 0) 4.dp else 16.dp),
                        style = MaterialTheme.typography.labelLarge,
                    )
                    if (chapter.next != null) TextButton(onSkip) { Text("Omitir", color = colors.onBackground) }
                }
                Column(Modifier.padding(start = Margin, end = Margin, top = 8.dp).semantics(mergeDescendants = true) {}) {
                    Text(chapter.label, color = colors.onSurfaceVariant)
                    CountedMoney(chapter.left, colors.onBackground, MaterialTheme.typography.displayMedium)
                }
            }
        }
    }
}

/** Always the same million, and how each decision shares it out. */
@Composable
private fun Money(chapter: Chapter, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val parts = listOf(
        Triple("Libre", chapter.left, colors.primary),
        Triple("Viaje", chapter.aside, colors.primary.copy(alpha = 0.5f)),
        Triple("Mercado", chapter.spent, colors.outline),
    )
    Column(modifier.widthIn(max = 560.dp).fillMaxWidth().padding(horizontal = Margin), Arrangement.spacedBy(12.dp)) {
        val shares = parts.map { animateFloatAsState(it.second.toFloat() / Story.START, tween(700, easing = FastOutSlowInEasing)) }
        Canvas(Modifier.fillMaxWidth().height(36.dp)) {
            val gap = 4.dp.toPx()
            var x = 0f
            for ((index, share) in shares.withIndex()) {
                val wide = share.value * size.width
                val isLast = x + wide > size.width - 1
                val block = Size(if (isLast) wide else wide - gap, size.height)
                if (wide > gap) drawRoundRect(parts[index].third, Offset(x, 0f), block, CornerRadius(8.dp.toPx()))
                x += wide
            }
        }
        // Their places are kept, so nothing moves when they come.
        if (LocalDensity.current.fontScale > 1.3f) for ((label, amount, color) in parts) Share(label, amount, color, Modifier.fillMaxWidth())
        else Row { for ((label, amount, color) in parts) Share(label, amount, color, Modifier.weight(1f)) }
    }
}

@Composable
private fun Share(label: String, amount: Long, color: Color, modifier: Modifier) {
    val colors = MaterialTheme.colorScheme
    val isThere = amount > 0
    val ink by animateColorAsState(if (isThere) colors.onSurface else colors.onSurfaceVariant)
    Column(modifier.semantics(mergeDescendants = true) {}) {
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).background(color, CircleShape))
            Quiet(label)
        }
        Text(formatMoney(amount), color = ink, style = MaterialTheme.typography.labelLarge)
    }
}

@Composable
private fun Telling(page: Int, withMoney: Boolean) {
    val chapter = chapters[page]
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
        if (withMoney) Money(chapter, Modifier.padding(top = 16.dp))
        Column(Modifier.widthIn(max = 560.dp).fillMaxWidth().padding(horizontal = Margin, vertical = 24.dp), Arrangement.spacedBy(8.dp)) {
            Quiet("Paso ${page + 1} de ${chapters.size}")
            Text(
                chapter.title, Modifier.semantics { heading() },
                style = MaterialTheme.typography.headlineMedium.copy(lineBreak = LineBreak.Heading),
            )
            Text(chapter.detail)
            chapter.reach?.let { Reached(it) }
        }
    }
}

@Composable
private fun Reached(reach: Reach) = Column(Modifier.padding(top = 12.dp), Arrangement.spacedBy(8.dp)) {
    Row {
        Text(reach.label, Modifier.weight(1f), style = MaterialTheme.typography.labelLarge)
        Text(formatMoney(reach.amount), style = MaterialTheme.typography.labelLarge)
    }
    Bar(reach.amount.toFloat() / reach.whole, MaterialTheme.colorScheme.primary)
    Quiet(reach.detail)
}

/** The button says what happens next in the story, and at the end what the person can do. */
@Composable
private fun Answers(next: String?, signedIn: Boolean, onNext: () -> Unit, onLeave: (isNew: Boolean) -> Unit) = Column(
    Modifier.widthIn(max = 560.dp).padding(horizontal = Margin, vertical = 12.dp),
    Arrangement.spacedBy(12.dp),
) {
    when {
        next != null -> MainButton(next, enabled = true, onClick = onNext)
        signedIn -> MainButton("Listo", enabled = true) { onLeave(false) }
        else -> {
            MainButton("Crear mi cuenta", enabled = true) { onLeave(true) }
            SecondButton("Ya tengo cuenta", Modifier.fillMaxWidth()) { onLeave(false) }
        }
    }
}
