package com.dar3kdev.nuvora.design

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

/** What is written over the sky, with the colors that can be read there. */
@Composable
fun OverSky(content: @Composable () -> Unit) {
    val light = LocalAmbience.current
    val accent = MaterialTheme.colorScheme.primary
    val colors = MaterialTheme.colorScheme.copy(
        primary = if (contrast(accent, light.sky) < 4.5f) light.ink else accent,
        background = light.sky, onBackground = light.ink, surface = light.horizon, onSurface = light.ink,
        surfaceVariant = Color.White.copy(alpha = if (light.hasLightInk) 0.16f else 0.45f), onSurfaceVariant = light.quietInk,
        error = if (light.hasLightInk) Color(0xFFFFB3A0) else Color(0xFF95240E),
    )
    MaterialTheme(colors, typography = MaterialTheme.typography) {
        CompositionLocalProvider(LocalContentColor provides light.ink, content = content)
    }
}

private tailrec fun Context.activity(): Activity? = this as? Activity ?: (this as? ContextWrapper)?.baseContext?.activity()

/** The clock and the battery of the phone, dark or clear as what is behind them needs. */
@Composable
fun StatusBarInk(overSky: Boolean) {
    val isDark = if (overSky) !LocalAmbience.current.hasLightInk else MaterialTheme.colorScheme.background.luminance() > 0.5f
    val activity = LocalContext.current.activity() ?: return
    val view = LocalView.current
    // Only when it changes: the screen that is leaving does not take it from the one that comes in.
    DisposableEffect(isDark) {
        WindowCompat.getInsetsController(activity.window, view).isAppearanceLightStatusBars = isDark
        onDispose {}
    }
}
