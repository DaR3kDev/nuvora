package com.dar3kdev.nuvora.feature.shared

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.Bar
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.colorsOf
import com.dar3kdev.nuvora.design.flag
import com.dar3kdev.nuvora.design.shape
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.rules.goalPercent
import kotlin.math.abs

private val soft = Color.White.copy(alpha = 0.82f)

/** A credit card drawn as one: what is owed, and how much of its limit is left. */
@Composable
fun BankCard(account: Account, onClick: (() -> Unit)? = null) {
    // The dark tone of the accent in both themes: a card does not change color at night.
    val color = colorsOf(LocalPreferences.current.accent, isDark = false).first
    val shape = RoundedCornerShape(20.dp)
    val content = @Composable { CardFace(account) }
    val size = Modifier.fillMaxWidth().widthIn(max = 520.dp)
    if (onClick == null) Surface(size, shape, color, content = content)
    else Surface(onClick, size, shape = shape, color = color, content = content)
}

@Composable
private fun CardFace(account: Account) {
    val used = maxOf(0, -account.balance)
    val limit = account.creditLimit
    Column(
        Modifier.drawBehind {
            // In the corner, whatever the shape of the card.
            val unit = maxOf(size.width / 340, size.height / 200)
            withTransform({
                translate(size.width - 340 * unit, size.height - 200 * unit)
                scale(unit, unit, Offset.Zero)
            }) {
                shape("M120 200 L214 92 L252 136 L300 60 L380 200 Z", Color.White.copy(alpha = 0.08f))
                shape("M300 60 L292 104 L312 138 L300 200 H380 Z", Color.Black.copy(alpha = 0.1f))
                shape("M214 92 L208 128 L224 156 L216 200 H280 L252 136 Z", Color.Black.copy(alpha = 0.08f))
            }
        }.heightIn(min = 196.dp).padding(20.dp),
        Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
    ) {
        Row(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            Text(
                account.name, Modifier.weight(1f), Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis,
                style = MaterialTheme.typography.labelLarge,
            )
            Chip()
        }
        Column {
            Text(if (account.balance > 0) "A favor" else "Debes", color = soft, style = MaterialTheme.typography.bodyMedium)
            Text(money(abs(account.balance)), color = Color.White, style = MaterialTheme.typography.displaySmall)
        }
        if (limit != null) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Bar(if (limit > 0) used.toFloat() / limit else 0f, Color.White, track = Color.White.copy(alpha = 0.28f))
                Text(
                    if (used > limit) "Te pasaste del cupo por ${money(used - limit)}"
                    else "Te quedan ${money(limit - used)} de ${money(limit)}",
                    color = soft, style = MaterialTheme.typography.bodyMedium,
                )
            }
        }
    }
}

@Composable
private fun Chip() = Canvas(Modifier.size(38.dp, 28.dp).clip(RoundedCornerShape(6.dp)).background(Color(0xFFE9C77B))) {
    val unit = size.width / 38
    val lines = Path().apply {
        moveTo(0f, 10f)
        lineTo(12f, 10f)
        lineTo(12f, 18f)
        lineTo(0f, 18f)
        moveTo(38f, 10f)
        lineTo(26f, 10f)
        lineTo(26f, 18f)
        lineTo(38f, 18f)
        moveTo(12f, 10f)
        quadraticTo(19f, 3f, 26f, 10f)
        moveTo(12f, 18f)
        quadraticTo(19f, 25f, 26f, 18f)
    }
    withTransform({ scale(unit, unit, Offset.Zero) }) { drawPath(lines, Color(0xFF9A7631), style = Stroke(1.4f)) }
}

/** How strong the color of the money is in each pocket, from the fullest one. The rest share the last one. */
private val tones = listOf(0.72f, 0.56f, 0.42f, 0.32f, 0.24f)
val TONE_COUNT = tones.size

fun toneAt(place: Int) = tones[place.coerceIn(tones.indices)]

fun byBalance(pockets: List<Pocket>) =
    pockets.filter { it.status != PocketStatus.Archived }.sortedByDescending(Pocket::balance)

/** The tone of one pocket, the same on every screen, so it can be recognized without its name. */
fun toneOf(id: String, pockets: List<Pocket>) = toneAt(byBalance(pockets).indexOfFirst { it.id == id })

/** Without a goal there is no level to show: only whether it holds something. */
private const val SOME = 0.24f

/** How open the lid is while there is room for more, in degrees. */
private const val AJAR = -5f

/**
 * A pocket as what it is: a box that fills up to its goal, and gets its lid once it is reached. Only
 * a drawing: whoever uses it writes the percent next to it. A lively one shows what happens to it: a
 * coin that falls in, and a flag at the goal.
 */
@Composable
fun PocketBox(
    id: String,
    balance: Long,
    goal: Long?,
    tone: Float,
    height: Dp,
    modifier: Modifier = Modifier,
    lively: Boolean = false,
) {
    val colors = MaterialTheme.colorScheme
    val paint = pocketColor(id, tone)
    val part = if (goal != null) goalPercent(balance, goal) / 100f else if (balance > 0) SOME else 0f
    val closed = goal != null && part >= 1f
    val level by animateFloatAsState(part.coerceIn(0f, 1f), tween(700))
    val lid by animateFloatAsState(if (closed) 0f else AJAR, tween(350))
    val mark = chosenIcon(id) ?: if (closed) Icons.Check else null
    var last by remember { mutableLongStateOf(balance) }
    val fall = remember { Animatable(1f) }
    LaunchedEffect(balance) {
        val more = balance > last
        last = balance
        if (more && lively) {
            fall.snapTo(0f)
            fall.animateTo(1f, tween(650))
        }
    }
    Box(modifier.fillMaxWidth().height(height).clearAndSetSemantics {}) {
        if (lively && closed) {
            val pole = colors.onSurfaceVariant
            Canvas(Modifier.align(Alignment.TopCenter).offset(16.dp, (-36).dp).size(34.dp, 48.dp)) {
                val unit = size.width / 68
                withTransform({
                    scale(unit, unit, Offset.Zero)
                    translate(6f, 98f)
                }) { flag(0.6f, pole) }
            }
        }
        Column(Modifier.fillMaxSize().padding(top = 12.dp)) {
            Box(
                Modifier.fillMaxWidth().height(8.dp)
                    .graphicsLayer {
                        rotationZ = lid
                        transformOrigin = TransformOrigin(0f, 1f)
                    }
                    .clip(RoundedCornerShape(3.dp)).background(if (closed) paint else colors.outline),
            )
            Box(
                Modifier.weight(1f).fillMaxWidth().padding(horizontal = 6.dp)
                    .clip(RoundedCornerShape(bottomStart = 12.dp, bottomEnd = 12.dp)).background(colors.surfaceVariant),
                Alignment.Center,
            ) {
                Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().fillMaxHeight(level).background(paint))
                if (mark != null) {
                    Box(Modifier.size(32.dp).clip(CircleShape).background(colors.background), Alignment.Center) {
                        Symbol(mark, size = 18.dp)
                    }
                }
            }
        }
        if (fall.value < 1f) {
            Box(
                Modifier.align(Alignment.TopCenter)
                    .graphicsLayer {
                        // Faster as it falls.
                        translationY = -30.dp.toPx() + fall.value * fall.value * (height.toPx() - 10.dp.toPx())
                        alpha = ((1 - fall.value) * 5).coerceAtMost(1f)
                    }
                    .size(20.dp).clip(CircleShape).background(Color(0xFFF6CB72)).border(3.dp, Color(0xFFD99A3A), CircleShape),
            )
        }
    }
}
