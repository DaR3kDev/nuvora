package com.dar3kdev.nuvora.design

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.dp
import kotlin.math.absoluteValue
import kotlin.math.floor
import kotlin.math.sin

// One landscape, as wide as several screens, with a trail that goes through all of it. Each place is
// one screen wide. It is measured in dp: from the left of the first place, and up from the bottom.

/** How high the land is. Over it there is only sky, where it can be written. */
val LAND = 144.dp

/** How high the land is at the top of the other screens, and how much smaller. */
val FAR_LAND = 48.dp
private const val AFAR = 0.42f

/** How many places there are, one next to the other. */
private const val PLACES = 4

// How much of what the camera moves each layer does: the farther, the less.
private const val FAR = 0.16f
private const val MIDDLE = 0.46f

/** Where there is water between the hills, as a part of the width of a place. */
private val lakes = listOf(0.34f, 1.12f, 2.05f)

/** Where the flag of the third place is, as a part of its width. */
private const val FLAG = 0.2f

/** Where the rabbit waits in each place, as a part of its width. */
private val spots = listOf(0.62f, 0.3f, 0.66f, 0.28f)

fun spotOf(place: Int, width: Float) = (place + spots[place.coerceIn(spots.indices)]) * width

private fun farHill(x: Float) = 44 + 5 * sin(x / 74)
private fun hill(x: Float) = 62 + 9 * sin(x / 128) + 5 * sin(x / 57 + 2)
private fun ground(x: Float) = 40 + 6 * sin(x / 95 + 0.6f) + 3 * sin(x / 41)
private fun trail(x: Float) = ground(x) - 14 + 2.5f * sin(x / 52)
private fun edge(x: Float) = 8 + 3.5f * sin(x / 88 + 1)

/** Always the same for each `index`, from 0 to 1. */
internal fun chance(index: Int, of: Int): Float {
    val turn = sin(index * 12.9898f + of * 78.233f) * 43_758.547f
    return turn - floor(turn)
}

/**
 * The land where the app happens. `place` is where the camera is, also halfway between two, and
 * `scrolled` how far up the page went, in pixels. `zoom` brings the land closer: then `walker` goes by
 * the parts of a narrower place. The rest is only a drawing: nothing is read aloud.
 */
@Composable
fun World(
    walker: Walker,
    modifier: Modifier = Modifier,
    place: () -> Float = { 0f },
    scrolled: () -> Float = { 0f },
    eyesClosed: Boolean = false,
    zoom: Float = 1f,
) {
    val light = LocalAmbience.current
    val day = LocalDayClock.current
    val page = MaterialTheme.colorScheme.background
    val clock = remember { mutableFloatStateOf(0f) }
    val height = remember { mutableFloatStateOf(Float.MAX_VALUE) }
    EachFrame({ scrolled() < height.floatValue }) { time, passed ->
        walker.step(passed)
        clock.floatValue = time
        walker.isMoving
    }
    /** `share` is how much it goes with the camera, and `sinks` how much it stays behind when the page goes up. */
    @Composable
    fun BoxScope.layer(share: Float, sinks: Float, draw: DrawScope.(Scene) -> Unit) = Box(
        Modifier.matchParentSize()
            .graphicsLayer {
                translationX = -place() * size.width * share
                translationY = scrolled() * sinks
            }
            .drawWithCache {
                val unit = density * zoom
                val width = size.width / unit
                val scene = Scene(light, day, width, width * (1 + (PLACES - 1) * share))
                onDrawBehind {
                    withTransform({
                        translate(0f, size.height)
                        scale(unit, unit, Offset.Zero)
                    }) {
                        scene.time = clock.floatValue
                        val from = place() * scene.width * share
                        scene.stage = Stage(scene.time, from - 40, from + scene.width + 40)
                        draw(scene)
                    }
                }
            },
    )
    Box(
        modifier.onSizeChanged { height.floatValue = it.height.toFloat() }.graphicsLayer {
            translationY = -scrolled()
            // It goes with the land: what stays behind would come out under it, behind the cards.
            clip = true
        },
    ) {
        Sky(light, day, zoom)
        layer(0.08f, 0.42f) {
            twinkles(it.stage, light.night)
            clouds(it)
        }
        layer(FAR, 0.34f) { mountains(it) }
        layer(MIDDLE, 0.18f) { woods(it) }
        layer(1f, 0f) { scene ->
            land(scene, page)
            landmarks(scene)
            cast(scene.shadow, walker.x, -trail(walker.x) + 3, 16f)
            rabbit(walker.x, -trail(walker.x) + 2, walker.pose(scene.time, eyesClosed), 1.15f, light::over)
            sparks(scene)
        }
    }
}

/** What each layer needs to be drawn, kept from one frame to the next. */
private class Scene(val light: Ambience, val day: DayClock, val width: Float, val length: Float) {
    var time = 0f
    var stage = Stage(0f, 0f, width)
    val shadow get() = day.shadow()

    val hill = outline(::hill)
    val farHill = outline(::farHill)
    val ground = outline(::ground)
    val edge = outline(::edge)
    val trail = Path().apply {
        moveTo(-MARGIN, -trail(-MARGIN))
        along { lineTo(it, -trail(it)) }
    }

    private inline fun along(draw: (Float) -> Unit) {
        var x = -MARGIN
        while (x < length + MARGIN) {
            x += 8
            draw(x)
        }
    }

    private fun outline(top: (Float) -> Float) = Path().apply {
        moveTo(-MARGIN, 40f)
        along { lineTo(it, -top(it)) }
        lineTo(length + MARGIN, 40f)
        close()
    }

    fun sees(x: Float) = x in stage.from..stage.to

    private companion object {
        const val MARGIN = 60f
    }
}

/**
 * A far piece of the same land, for the top of the other screens: `name` chooses which one. It stands
 * still, so nothing moves next to a form.
 */
@Composable
fun Horizon(name: String, modifier: Modifier = Modifier) {
    val light = LocalAmbience.current
    val day = LocalDayClock.current
    val page = MaterialTheme.colorScheme.background
    Box(modifier.clipToBounds()) {
        Sky(light, day, shines = false)
        Spacer(
            Modifier.matchParentSize().drawWithCache {
                val unit = density * AFAR
                val width = size.width / unit
                val from = (name.hashCode() % 997).absoluteValue.toFloat()
                val scene = Scene(light, day, width, from + width)
                scene.stage = Stage(0f, from - 40, from + width + 40)
                onDrawBehind {
                    withTransform({
                        translate(-from * unit, size.height)
                        scale(unit, unit, Offset.Zero)
                    }) {
                        mountains(scene)
                        woods(scene)
                        drawPath(scene.ground, light.ground)
                        // Lower than in the sections, so little of it is lost.
                        at(0f, -12f) { drawPath(scene.edge, page) }
                    }
                }
            },
        )
    }
}

private fun DrawScope.clouds(scene: Scene) {
    cloud(scene.stage, scene.width * 0.16f, -112f, 0.42f, scene.light.cloud)
    cloud(scene.stage, scene.width * 0.58f, -122f, 0.3f, scene.light.cloud)
    if (scene.light.night < 0.5f) flock(scene.stage, -112f, scene.light.pineShade)
}

private fun DrawScope.mountains(scene: Scene) = with(scene.light) {
    val step = 104f
    // The lit side is the one of the sun.
    val turned = scene.day.fromRight()
    val (left, right) = lerp(peak, peakShade, turned) to lerp(peakShade, peak, turned)
    val whites = lerp(snow, snowShade, turned) to lerp(snowShade, snow, turned)
    for (index in 0..(scene.length / step).toInt() + 1) {
        val x = index * step + chance(index, 1) * 36 - 20
        val top = 84 + chance(index, 2) * 38
        val snowy = whites.takeIf { top > 98 }
        peak(x, -top, 64 + chance(index, 3) * 30, 70 + chance(index, 4) * 30, left, right, snowy, base = 0f)
    }
    drawPath(scene.farHill, lerp(peakShade, hill, 0.55f))
}

private fun DrawScope.woods(scene: Scene) {
    drawPath(scene.hill, scene.light.hill)
    for ((index, part) in lakes.withIndex()) {
        val x = part * scene.width
        if (scene.sees(x)) lake(scene.stage, x, -hill(x) + 13, 50f + chance(index, 12) * 14, scene.light)
    }
    val step = 46f
    for (index in 0..(scene.length / step).toInt() + 1) {
        // In groups, with clearings between them.
        if (chance(index / 3, 5) < 0.3f) continue
        val x = index * step + chance(index, 6) * 26 - 10
        if (scene.sees(x)) pine(scene.stage, x, -hill(x) + 4, 0.34f + chance(index, 7) * 0.2f, scene.light.pine, scene.light.pineShade)
    }
}

/** Grass and flowers next to the trail, which close at night. */
private fun DrawScope.meadow(scene: Scene) {
    val step = 23f
    val light = scene.light
    for (index in (scene.stage.from / step).toInt()..(scene.stage.to / step).toInt() + 1) {
        val kind = chance(index, 13)
        if (kind < 0.35f) continue
        val x = index * step + chance(index, 14) * 16
        // Half of it behind the trail.
        val y = if (index % 2 == 0) -edge(x) - 4 else -ground(x) + 3
        if (kind < 0.76f) grass(scene.time, x, y, 0.7f + chance(index, 15) * 0.5f, light.pine)
        else flower(scene.time, x, y, 0.8f + chance(index, 15) * 0.4f, 1 - light.night, light.pineShade, light.over(petals[index.mod(petals.size)]))
    }
}

private val petals = listOf(Color(0xFFFFF3D9), Color(0xFFF7B7C8), Color(0xFFB79CF7))

private fun DrawScope.land(scene: Scene, page: Color) {
    drawPath(scene.ground, scene.light.ground)
    // The one of the flag, behind the trail.
    val top = (FLAG + 2) * scene.width
    shape("M-60 20 Q-24 -28 0 -28 Q24 -28 60 20 Z", scene.light.ground, top, -ground(top) + 3)
    drawPath(scene.trail, scene.light.trail, style = Stroke(9f, cap = StrokeCap.Round))
    meadow(scene)
    // The page starts as one more hill.
    drawPath(scene.edge, page)
}

/** What makes each place different from the others. */
private fun DrawScope.landmarks(scene: Scene) {
    val (light, width) = scene.light to scene.width
    fun at(place: Int, part: Float, draw: DrawScope.(x: Float, y: Float) -> Unit) {
        val x = (place + part) * width
        if (scene.sees(x)) draw(x, -ground(x) + 3)
    }
    val shadow = scene.shadow
    fun tree(place: Int, part: Float, size: Float) = at(place, part) { x, y ->
        cast(shadow, x, y, 26 * size)
        pine(scene.stage, x, y, size, light.pine, light.pineShade)
    }
    fun sign(part: Float, size: Float) = at(1, part) { x, y ->
        cast(shadow, x, y, 20 * size)
        signpost(x, y, size, light::over)
        lantern(scene.time, x, y, size, light.night)
    }
    tree(0, 0.05f, 0.86f)
    tree(0, 0.17f, 0.6f)
    tree(0, 0.94f, 0.8f)
    sign(0.62f, 0.5f)
    sign(0.84f, 0.62f)
    tree(1, 0.06f, 0.7f)
    at(2, FLAG) { x, y -> at(x, y - 26, 0.52f) { flag(scene.time, light.over(Color(0xFFF6F0FF))) } }
    tree(2, 0.93f, 0.74f)
    at(3, 0.7f) { x, y ->
        cast(shadow, x, y + 4, 24f)
        deer(scene.stage, x, y + 4, 0.72f, light::over)
    }
    tree(3, 0.9f, 0.9f)
    tree(3, 0.06f, 0.62f)
}

/** Seeds that the wind takes by day, and fireflies that light up at night. */
private fun DrawScope.sparks(scene: Scene) {
    val (time, night) = scene.time to scene.light.night
    val span = scene.stage.to - scene.stage.from
    for (index in 0 until 8) {
        val wind = 7 * (1 - night) + 2
        val x = scene.stage.from + (chance(index, 8) * span + time * wind * (0.6f + chance(index, 9))) % span
        val y = -30 - chance(index, 10) * 62 + sin(time * 0.7f + index) * 7
        val shine = 0.35f + 0.55f * maxOf(0f, sin(time * (0.8f + chance(index, 11)) + index * 2))
        if (night > 0) drawCircle(scene.light.spark, 4.4f, Offset(x, y), alpha = shine * 0.25f * night)
        drawCircle(scene.light.spark, 1.3f, Offset(x, y), alpha = shine)
    }
}
