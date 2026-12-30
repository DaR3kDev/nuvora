package com.dar3kdev.nuvora.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf
import com.dar3kdev.nuvora.Preferences
import com.dar3kdev.nuvora.rules.formatMoney

val LocalPreferences = staticCompositionLocalOf { Preferences() }

const val HIDDEN = "$\u00A0•••••"

/**
 * An amount on a screen that others may see: hidden when the person asks for it. Forms use
 * `formatMoney`, because there the amount is what is being decided.
 */
@Composable
@ReadOnlyComposable
fun money(amount: Long): String = amounts(LocalPreferences.current.hideAmounts)(amount)

/** How to write an amount, where there is no screen to ask. */
fun amounts(hidden: Boolean): (Long) -> String = if (hidden) { _ -> HIDDEN } else ::formatMoney
