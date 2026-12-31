package com.dar3kdev.nuvora.feature.session

import android.animation.ValueAnimator
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.tween
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.DayClock
import com.dar3kdev.nuvora.design.LAND
import com.dar3kdev.nuvora.design.LocalDayClock
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.Margin
import com.dar3kdev.nuvora.design.OverSky
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.StatusBarInk
import com.dar3kdev.nuvora.design.UnderSky
import com.dar3kdev.nuvora.design.Walker
import com.dar3kdev.nuvora.design.World
import com.dar3kdev.nuvora.design.between
import com.dar3kdev.nuvora.design.isRoomy
import com.dar3kdev.nuvora.design.spotOf
import com.dar3kdev.nuvora.feature.shared.LocalPreferences
import com.dar3kdev.nuvora.feature.shared.Logo
import com.dar3kdev.nuvora.feature.shared.isDark
import kotlin.math.round

/** The part of the trail that is seen: the one of the signposts. */
private const val PLACE = 1

/** How long before now the landscape begins, in minutes, and how much it takes to get to now. */
private const val EARLIER = 150f
private const val JOURNEY_MS = 2_600

/** Between two of these minutes the colors do not change, so few of them are made. */
private const val STEP = 3f

/**
 * The first thing that is seen: the land at the hour that it is, with the rabbit on its way. The time
 * goes by in it until it gets to now.
 */
@Composable
fun ArrivalScreen(isFirst: Boolean, onStart: () -> Unit, onKnown: () -> Unit, onTour: () -> Unit) {
    val now = LocalDayClock.current
    // Only the first time: turning the phone is not arriving.
    var arrived by rememberSaveable { mutableStateOf(!ValueAnimator.areAnimatorsEnabled()) }
    val clock = remember(now) { DayClock(now.schedule, if (arrived) now.minute else now.minute - EARLIER) }
    val entrance = remember { Animatable(if (arrived) 1f else 0f) }
    LaunchedEffect(now, now.minute) {
        // After midnight it goes on, not back.
        if (now.minute < clock.minute) clock.minute -= 24 * 60
        if (arrived) clock.minute = now.minute
        else animate(clock.minute, now.minute, animationSpec = tween(JOURNEY_MS, easing = FastOutSlowInEasing)) { at, _ ->
            clock.minute = if (at == now.minute) at else round(at / STEP) * STEP
        }
        arrived = true
    }
    LaunchedEffect(Unit) { entrance.animateTo(1f, tween(1_100, delayMillis = 200)) }
    UnderSky(clock, isDark(LocalPreferences.current.mode)) {
        StatusBarInk(overSky = true)
        val window = LocalWindowInfo.current.containerDpSize
        val land = @Composable { zoom: Float, modifier: Modifier -> Land(zoom, entrance.asState(), modifier) }
        val answers = @Composable { modifier: Modifier -> Answers(isFirst, entrance.asState(), onStart, onKnown, onTour, modifier) }
        if (window.width > window.height && window.height < 480.dp) {
            Row(Modifier.fillMaxSize()) {
                land(1f, Modifier.weight(1.3f).fillMaxHeight())
                Box(Modifier.weight(1f).fillMaxHeight().verticalScroll(rememberScrollState()), Alignment.Center) {
                    answers(Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Vertical + WindowInsetsSides.End)))
                }
            }
        } else {
            val zoom = if (window.isRoomy) 2.1f else if (window.height < 640.dp) 1.1f else 1.6f
            Filling(
                { land(zoom, Modifier.fillMaxWidth()) },
                { answers(Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom + WindowInsetsSides.Horizontal))) },
            )
        }
    }
}

/** `below` as tall as it needs and `above` with the rest of the screen. If they do not fit, the page goes down. */
@Composable
private fun Filling(above: @Composable () -> Unit, below: @Composable () -> Unit) {
    val height = LocalWindowInfo.current.containerSize.height
    Layout(
        {
            Box(propagateMinConstraints = true) { above() }
            Box(Modifier.fillMaxWidth(), Alignment.TopCenter) { below() }
        },
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
    ) { (top, bottom), limits ->
        val end = bottom.measure(limits.copy(minHeight = 0))
        val rest = maxOf(height - end.height, 0)
        val start = top.measure(limits.copy(minHeight = rest))
        layout(limits.maxWidth, start.height + end.height) {
            start.place(0, 0)
            end.place(0, start.height)
        }
    }
}

/** Comes up into its place, after the ones with a smaller `turn`. Its place does not move. */
private fun Modifier.rises(entrance: State<Float>, turn: Int) = graphicsLayer {
    val part = between(entrance.value, turn * 0.14f, turn * 0.14f + 0.44f)
    alpha = part
    translationY = (1 - part) * 24.dp.toPx()
}

@Composable
private fun Land(zoom: Float, entrance: State<Float>, modifier: Modifier) {
    val density = LocalDensity.current.density
    var width by remember { mutableFloatStateOf(0f) }
    Box(modifier.clipToBounds().onSizeChanged { width = it.width / (density * zoom) }, propagateMinConstraints = true) {
        if (width > 0) {
            val rabbit = remember(width) {
                val spot = spotOf(PLACE, width)
                // It comes from outside to receive the person.
                if (ValueAnimator.areAnimatorsEnabled()) Walker(spot - width * 0.45f).apply { go(spot) } else Walker(spot)
            }
            World(
                rabbit,
                Modifier.matchParentSize().pointerInput(rabbit) {
                    detectTapGestures { rabbit.touch(PLACE * width + it.x / (density * zoom)) }
                },
                place = { PLACE.toFloat() }, zoom = zoom,
            )
        }
        OverSky {
            Column(
                Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Start))
                    .padding(start = Margin, end = Margin, top = 20.dp, bottom = LAND * zoom),
                Arrangement.spacedBy(12.dp),
            ) {
                Row(Modifier.rises(entrance, 0), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                    Logo(40.dp)
                    Text("Nuvora", style = MaterialTheme.typography.titleLarge)
                }
                Text(
                    "Tu dinero, claro a cualquier hora", Modifier.rises(entrance, 1).widthIn(max = 480.dp).semantics { heading() },
                    // Two lines alike, and not a word alone.
                    style = MaterialTheme.typography.displaySmall.copy(lineBreak = LineBreak.Heading),
                )
                Text(
                    "Anota lo que entra y lo que sale, aparta para tus metas y mira cuánto te queda libre.",
                    Modifier.rises(entrance, 2).widthIn(max = 420.dp),
                )
            }
        }
    }
}

@Composable
private fun Answers(
    isFirst: Boolean, entrance: State<Float>,
    onStart: () -> Unit, onKnown: () -> Unit, onTour: () -> Unit, modifier: Modifier,
) = Column(
    modifier.widthIn(max = 480.dp).padding(horizontal = Margin, vertical = 12.dp),
    Arrangement.spacedBy(12.dp),
    Alignment.CenterHorizontally,
) {
    MainButton(if (isFirst) "Empezar" else "Crear mi cuenta", enabled = true, Modifier.rises(entrance, 3), onClick = onStart)
    SecondButton("Ya tengo cuenta", Modifier.fillMaxWidth().rises(entrance, 4), onClick = onKnown)
    // The first time, starting shows it.
    if (!isFirst) {
        TextButton(onTour, Modifier.rises(entrance, 4)) { Text("Mira cómo funciona", color = MaterialTheme.colorScheme.onSurfaceVariant) }
    }
}
