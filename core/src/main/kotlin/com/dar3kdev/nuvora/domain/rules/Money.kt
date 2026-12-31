package com.dar3kdev.nuvora.domain.rules

import kotlin.math.absoluteValue

/** Largest amount a single field accepts, in whole pesos. */
internal const val MAX_AMOUNT = 999_999_999_999

/** "1200000" → "1.200.000" */
fun groupDigits(digits: String): String = digits.reversed().chunked(3).joinToString(".").reversed()

/** 1200000 → "$ 1.200.000". The space does not break, so the sign never ends a line alone. */
fun formatMoney(amount: Long): String {
    val sign = if (amount < 0) "-" else ""
    return "$sign$\u00A0${groupDigits(amount.absoluteValue.toString())}"
}

/** What is seen instead of an amount when the person hides them. */
private const val HIDDEN = "$\u00A0•••••"

/** How to write the amounts that others may see. */
fun amounts(hidden: Boolean): (Long) -> String = if (hidden) { _ -> HIDDEN } else ::formatMoney

/** Cents are one or two digits after a comma: with three, the comma is separating thousands. */
private val cents = Regex(",[0-9]{1,2}$")

/** Whole pesos in what was typed or pasted. The cents of "35.000,00" are left out. */
fun readMoney(text: String): Long =
    text.trimEnd().replace(cents, "")
        .filter { it in '0'..'9' }
        // Far more than the largest amount, and it always fits.
        .take(15)
        .ifEmpty { "0" }
        .toLong()
