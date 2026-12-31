package com.dar3kdev.nuvora.design

import androidx.compose.ui.graphics.Color

/** The color that the person chooses for the app. */
enum class Accent(val label: String) {
    Violet("Violeta"), Blue("Azul"), Teal("Turquesa"), Olive("Oliva"),
    Amber("Ámbar"), Orange("Naranja"), Pink("Fucsia"), Graphite("Grafito"),
}

/** The color of the money, and what is written over it. */
fun colorsOf(accent: Accent, isDark: Boolean): Pair<Color, Color> {
    val (day, night, overNight) = when (accent) {
        Accent.Violet -> Triple(0xFF6538CF, 0xFFB99FFF, 0xFF1C0F45)
        Accent.Blue -> Triple(0xFF1D5FD1, 0xFF8FB8FF, 0xFF0B1F45)
        Accent.Teal -> Triple(0xFF0B7285, 0xFF6CCFE0, 0xFF06303A)
        Accent.Olive -> Triple(0xFF4F6600, 0xFFBCD46C, 0xFF262F00)
        Accent.Pink -> Triple(0xFFB0287F, 0xFFFF9BD2, 0xFF45092F)
        Accent.Amber -> Triple(0xFF8F5400, 0xFFF2B95C, 0xFF3B2400)
        Accent.Orange -> Triple(0xFFB24510, 0xFFFFA877, 0xFF441B00)
        Accent.Graphite -> Triple(0xFF45414F, 0xFFCFCBD9, 0xFF1A1820)
    }
    return if (isDark) Color(night) to Color(overNight) else Color(day) to Color.White
}
