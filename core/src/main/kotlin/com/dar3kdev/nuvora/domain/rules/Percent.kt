package com.dar3kdev.nuvora.domain.rules

import java.math.BigDecimal
import kotlin.math.roundToLong

// Percentages have up to two decimals. Everything is done with whole hundredths of a percent, so a
// decimal like 33.33 never leaves a rounding error in the pesos.
private fun hundredths(percent: Double) = (percent * 100).roundToLong()

private val written = Regex("[0-9]{1,3}(\\.[0-9]{0,2})?")

/** Reads "12,5" and "12.5" alike. Empty is 0, and what is not a percentage is null. */
fun parsePercent(text: String): Double? {
    val clean = text.trim().replace(',', '.')
    return if (clean.isEmpty()) 0.0 else clean.takeIf(written::matches)?.toDouble()
}

/** 12.5 → "12,5", the way decimals are written in Colombia. */
fun formatPercent(percent: Double): String =
    BigDecimal.valueOf(hundredths(percent), 2).stripTrailingZeros().toPlainString().replace('.', ',')

/** Whole pesos, rounded down. */
internal fun shareOf(amount: Long, percent: Double): Long = amount * hundredths(percent) / 10_000

/** How much of the goal is saved, from 0 to 100. Only a complete goal reaches 100. */
fun goalPercent(balance: Long, goal: Long): Int =
    if (goal <= 0) 0 else (balance.coerceIn(0, goal) * 100 / goal).toInt()

fun sumPercents(percents: List<Double>): Double = percents.sumOf(::hundredths) / 100.0

/**
 * Whole pesos for each percentage, in order. When they add up to 100, the last one takes what
 * rounding leaves over, so the amounts add up to `total`.
 */
fun splitSalary(total: Long, percents: List<Double>): List<Long> {
    val amounts = percents.map { shareOf(total, it) }
    if (sumPercents(percents) != 100.0) return amounts
    return amounts.dropLast(1) + (amounts.last() + total - amounts.sum())
}
