package com.dar3kdev.nuvora.feature.shared

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import com.dar3kdev.nuvora.domain.rules.amounts
import com.dar3kdev.nuvora.platform.Preferences

val LocalPreferences = staticCompositionLocalOf { Preferences() }

/**
 * An amount on a screen that others may see: hidden when the person asks for it. Forms use
 * `formatMoney`, because there the amount is what is being decided.
 */
@Composable
@ReadOnlyComposable
fun money(amount: Long): String = amounts(LocalPreferences.current.hideAmounts)(amount)

/** One that counts up or down to its new value. What is read aloud is always the last one. */
@Composable
fun CountedMoney(amount: Long, color: Color, style: TextStyle) {
    var last by rememberSaveable { mutableLongStateOf(amount) }
    val part = remember(amount) { Animatable(if (amount == last) 1f else 0f) }
    LaunchedEffect(amount) {
        if (amount == last) return@LaunchedEffect
        part.animateTo(1f, tween(700, easing = FastOutSlowInEasing))
        last = amount
    }
    val shown = if (amount == last) amount else last + ((amount - last) * part.value.toDouble()).toLong()
    val real = money(amount)
    Text(money(shown), Modifier.clearAndSetSemantics { text = AnnotatedString(real) }, color = color, style = style)
}
