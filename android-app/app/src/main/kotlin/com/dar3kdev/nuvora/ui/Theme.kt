package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

// The same colors as the current app: see `src/shared/theme/theme.ts`.
private val light = lightColorScheme(
    primary = Color(0xFF6538CF), onPrimary = Color.White,
    background = Color(0xFFF5F4F7), onBackground = Color(0xFF1A1820),
    surface = Color.White, onSurface = Color(0xFF1A1820),
    surfaceVariant = Color(0xFFEAE8EF), onSurfaceVariant = Color(0xFF66626F),
    tertiary = Color(0xFF17774A), outline = Color(0xFFDEDBE5), error = Color(0xFFBF3419), onError = Color.White,
)
private val dark = darkColorScheme(
    primary = Color(0xFFB99FFF), onPrimary = Color(0xFF1C0F45),
    background = Color(0xFF121214), onBackground = Color(0xFFEFEEF2),
    surface = Color(0xFF1C1C20), onSurface = Color(0xFFEFEEF2),
    surfaceVariant = Color(0xFF2A2A2F), onSurfaceVariant = Color(0xFFA5A2AD),
    tertiary = Color(0xFF6FD39B), outline = Color(0xFF38383F), error = Color(0xFFFF8F72), onError = Color(0xFF121214),
)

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
fun NuvoraTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (isSystemInDarkTheme()) dark else light,
        typography = texts,
        content = content,
    )
}
