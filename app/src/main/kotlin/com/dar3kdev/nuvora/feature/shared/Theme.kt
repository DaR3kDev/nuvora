package com.dar3kdev.nuvora.feature.shared

import android.view.ContextThemeWrapper
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.design.Accent
import com.dar3kdev.nuvora.design.UnderSky
import com.dar3kdev.nuvora.design.colorsOf
import com.dar3kdev.nuvora.design.rememberDayClock
import com.dar3kdev.nuvora.platform.IconLine
import com.dar3kdev.nuvora.platform.Preferences
import com.dar3kdev.nuvora.platform.ThemeMode

// The same colors as the web.
private val light = lightColorScheme(
    background = Color(0xFFF5F4F7), onBackground = Color(0xFF1A1820),
    surface = Color.White, onSurface = Color(0xFF1A1820),
    surfaceVariant = Color(0xFFEAE8EF), onSurfaceVariant = Color(0xFF66626F),
    tertiary = Color(0xFF17774A), outline = Color(0xFFDEDBE5), error = Color(0xFFBF3419), onError = Color.White,
)
private val dark = darkColorScheme(
    background = Color(0xFF121214), onBackground = Color(0xFFEFEEF2),
    surface = Color(0xFF1C1C20), onSurface = Color(0xFFEFEEF2),
    surfaceVariant = Color(0xFF2A2A2F), onSurfaceVariant = Color(0xFFA5A2AD),
    tertiary = Color(0xFF6FD39B), outline = Color(0xFF38383F), error = Color(0xFFFF8F72), onError = Color(0xFF121214),
)

@Composable
fun accentColor(accent: Accent): Color = colorsOf(accent, isDark(LocalPreferences.current.mode)).first

@Composable
fun isDark(mode: ThemeMode) = if (mode == ThemeMode.System) isSystemInDarkTheme() else mode == ThemeMode.Dark

private fun style(size: Int, line: Int, medium: Boolean = false) = TextStyle(
    fontSize = size.sp,
    lineHeight = line.sp,
    fontWeight = if (medium) FontWeight.Medium else FontWeight.Normal,
    // All the figures as wide, so the amounts line up.
    fontFeatureSettings = "tnum",
)

private val texts = Typography(
    displayMedium = style(44, 52, medium = true),
    displaySmall = style(34, 40, medium = true),
    headlineMedium = style(26, 32, medium = true),
    titleLarge = style(20, 28, medium = true),
    titleMedium = style(18, 24, medium = true),
    bodyLarge = style(16, 24),
    bodyMedium = style(14, 20),
    labelLarge = style(16, 24, medium = true),
)

@Composable
fun NuvoraTheme(preferences: Preferences = Preferences(), content: @Composable () -> Unit) {
    val isDark = isDark(preferences.mode)
    val colors = remember(isDark, preferences.accent, preferences.pureBlack) {
        val (accent, over) = colorsOf(preferences.accent, isDark)
        val base = (if (isDark) dark else light).copy(primary = accent, onPrimary = over)
        if (isDark && preferences.pureBlack) base.copy(background = Color.Black, surface = Color(0xFF151518)) else base
    }
    // The icons take their thickness from the theme of Android.
    val context = LocalContext.current
    val drawing = remember(context, preferences.iconLine) {
        val line = when (preferences.iconLine) {
            IconLine.Thin -> R.style.IconsThin
            IconLine.Normal -> R.style.IconsNormal
            IconLine.Thick -> R.style.IconsThick
        }
        ContextThemeWrapper(context, line)
    }
    CompositionLocalProvider(LocalPreferences provides preferences, LocalContext provides drawing) {
        UnderSky(rememberDayClock(), isDark) { MaterialTheme(colors, typography = texts, content = content) }
    }
}
