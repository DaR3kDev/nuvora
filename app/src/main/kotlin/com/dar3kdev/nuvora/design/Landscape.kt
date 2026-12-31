package com.dar3kdev.nuvora.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.dp

// The mountains, for the screens that have nothing to show yet. They are drawn on a
// canvas of 400 by 190, and what does not fit is cut from the top and the sides.

private const val WIDTH = 400f
private const val HEIGHT = 190f

enum class Scenery {
    /** A path that starts, with its first signpost. */
    Trail,

    /** The top, with its flag. */
    Summit,

    /** A valley with everything still ahead. */
    Valley,
}

/** Only a drawing: the text next to it says what it means. */
@Composable
fun Landscape(scenery: Scenery, modifier: Modifier = Modifier) {
    val clock = rememberClock()
    val light = LocalAmbience.current
    // The hills come up as it appears, the near ones from lower down.
    val rise = remember { Animatable(0f) }
    LaunchedEffect(Unit) { rise.animateTo(1f, tween(900, easing = FastOutSlowInEasing)) }
    // Wider, it would lose the tops of the mountains.
    val height = if (LocalWindowInfo.current.containerDpSize.isRoomy) 256.dp else 160.dp
    Box(modifier.fillMaxWidth().height(height).clip(RoundedCornerShape(24.dp))) {
        Canvas(Modifier.fillMaxSize()) {
            drawRect(Brush.verticalGradient(0f to light.sky, 0.75f to light.horizon))
            onStage { _, _ -> ground(scenery, light, 1 - rise.value) }
        }
        Canvas(Modifier.fillMaxSize()) {
            val time = clock.floatValue
            onStage { from, to -> at(0f, 60 * (1 - rise.value)) { life(scenery, light, Stage(time, from, to)) } }
        }
    }
}

/** `from` and `to` are the part of the canvas in sight, from side to side. */
private fun DrawScope.onStage(draw: DrawScope.(from: Float, to: Float) -> Unit) {
    val unit = maxOf(size.width / WIDTH, size.height / HEIGHT)
    val left = (size.width - WIDTH * unit) / 2
    val top = size.height - HEIGHT * unit
    withTransform({
        translate(left, top)
        scale(unit, unit, Offset.Zero)
    }) { draw(-left / unit, (size.width / unit) - left / unit) }
}

/** The sun of the hour, or the moon. */
private fun DrawScope.shining(light: Ambience, x: Float, y: Float, radius: Float) {
    drawCircle(light.sun, radius * 1.6f, Offset(x, y), alpha = 0.3f)
    drawCircle(light.sun, radius, Offset(x, y))
}

/** `missing` goes down to 0 as they come up. */
private fun DrawScope.ground(scenery: Scenery, light: Ambience, missing: Float) = with(light) {
    val snowy = snow to snowShade
    when (scenery) {
        Scenery.Trail -> {
            shining(light, 196f, 50f, 17f)
            at(0f, 20 * missing) { peak(286f, 36f, 120f, 130f, peak, peakShade, snowy) }
            at(0f, 40 * missing) { shape("M-600 124 Q100 84 220 112 T1000 96 V190 H-600 Z", hill) }
            at(0f, 60 * missing) { shape("M-600 156 Q60 122 200 140 T1000 132 V190 H-600 Z", ground) }
            at(0f, 80 * missing) { shape("M214 116 Q246 126 214 138 Q160 152 172 190 H262 Q230 158 250 142 Q268 124 226 115 Z", trail) }
        }
        Scenery.Summit -> {
            shining(light, 200f, 104f, 36f)
            at(0f, 20 * missing) { peak(52f, 104f, 110f, 110f, peak, peakShade) }
            at(0f, 40 * missing) { peak(352f, 98f, 110f, 120f, peak, peakShade) }
            // The near one stands out from the others.
            at(0f, 60 * missing) { peak(200f, 86f, 150f, 150f, lerp(peakShade, pine, 0.45f), lerp(peakShade, pine, 0.75f), snowy) }
        }
        Scenery.Valley -> {
            shining(light, 112f, 84f, 28f)
            at(0f, 20 * missing) { peak(20f, 84f, 120f, 120f, peak, peakShade) }
            at(0f, 40 * missing) { peak(302f, 34f, 130f, 150f, peak, peakShade, snowy) }
            at(0f, 60 * missing) { shape("M-600 136 Q60 106 200 130 T1000 114 V190 H-600 Z", hill) }
            at(0f, 80 * missing) { shape("M-600 170 Q100 140 220 158 T1000 152 V190 H-600 Z", ground) }
        }
    }
}

private fun DrawScope.life(scenery: Scenery, light: Ambience, stage: Stage) {
    fun tree(x: Float, y: Float, size: Float) = pine(stage, x, y, size, light.pine, light.pineShade)
    when (scenery) {
        Scenery.Trail -> {
            cloud(stage, 104f, 56f, 0.6f, light.cloud)
            if (light.night < 0.5f) flock(stage, 52f, light.pineShade)
            tree(48f, 128f, 0.7f)
            tree(82f, 122f, 0.55f)
            tree(352f, 122f, 0.7f)
            signpost(142f, 170f, 0.95f, light::over)
            lantern(stage.time, 142f, 170f, 0.95f, light.night)
            passingRabbit(stage, 176f, light::over)
        }
        Scenery.Summit -> {
            cloud(stage, 78f, 62f, 0.6f, light.cloud)
            cloud(stage, 334f, 50f, 0.5f, light.cloud)
            at(200f, 88f, 0.72f) { flag(stage.time) }
        }
        Scenery.Valley -> {
            cloud(stage, 226f, 48f, 0.55f, light.cloud)
            if (light.night < 0.5f) flock(stage, 66f, light.pineShade)
            tree(52f, 140f, 0.75f)
            tree(86f, 136f, 0.55f)
            tree(356f, 140f, 0.85f)
            deer(stage, 196f, 164f, 0.95f, light::over)
        }
    }
}
