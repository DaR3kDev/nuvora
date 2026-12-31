package com.dar3kdev.nuvora.domain.rules

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.double
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.int
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.long
import kotlinx.serialization.json.longOrNull

/** `rules.json` says what each rule answers. The server has the same ones: they cannot drift apart. */
class RulesTest {
    private fun run(rule: String, input: JsonArray): Any? {
        fun value(index: Int) = input[index].jsonPrimitive
        fun word(index: Int) = value(index).content
        fun numbers(index: Int) = input[index].jsonArray.map { it.jsonPrimitive.double }
        fun field(name: String) = input[0].jsonObject[name]?.jsonPrimitive
        fun text(name: String) = field(name)?.contentOrNull.orEmpty()
        fun amount(name: String) = field(name)!!.long
        return when (rule) {
            "formatMoney" -> formatMoney(value(0).long)
            "readMoney" -> readMoney(word(0))
            "monthAt" -> monthAt(word(0), value(1).int)
            "shiftMonth" -> shiftMonth(word(0), value(1).int)
            "rangeOf" -> rangeOf(word(0))
            "formatMonth" -> formatMonth(word(0))
            "formatRange" -> formatRange(word(0))
            "formatDay" -> formatDay(word(0), word(1))
            "formatDayOfMonth" -> formatDayOfMonth(word(0), word(1))
            "daysLeft" -> daysLeft(word(0), word(1))
            "nextDate" -> nextDate(word(0), word(1), word(2))
            "nextDay" -> nextDay(value(0).int, word(1))
            "parsePercent" -> parsePercent(word(0))
            "formatPercent" -> formatPercent(value(0).double)
            "shareOf" -> shareOf(value(0).long, value(1).double)
            "goalPercent" -> goalPercent(value(0).long, value(1).long)
            "sumPercents" -> sumPercents(numbers(0))
            "splitSalary" -> splitSalary(value(0).long, numbers(1))
            "suggestIcon" -> suggestIcon(word(0))
            "category" -> checkCategory(text("name"))
            "budget" -> checkBudget(amount("limit"))
            "debt" -> checkDebt(text("person"), amount("amount"), text("date"), field("dueDate")?.contentOrNull, text("note"))
            "plan" -> checkPlan(
                input[0].jsonArray.map { it.jsonPrimitive.content },
                input[1].jsonArray.map { it.jsonPrimitive.doubleOrNull },
            )
            "movement" -> checkMovement(
                amount("amount"), text("categoryId"), text("accountId"), text("date"), text("note"),
            )
            "transfer" -> checkTransfer(
                amount("amount"), text("fromAccountId"), text("toAccountId"), text("date"), text("note"),
            )
            "account" -> checkAccount(
                text("name"), amount("initialBalance"), field("creditLimit")?.longOrNull,
                field("cutoffDay")?.intOrNull, field("paymentDay")?.intOrNull,
            )
            "pocket" -> checkPocket(text("name"), text("accountId"), field("goalAmount")?.longOrNull)
            else -> error("There is no rule $rule")
        }
    }

    /** 12 and 12.0 are the same number for the server. */
    private fun plain(value: Any?): Any? = when (value) {
        is Number -> value.toDouble()
        is List<*> -> value.map(::plain)
        else -> value
    }

    private fun read(json: JsonElement): Any? = when (json) {
        is JsonNull -> null
        is JsonArray -> json.map(::read)
        is JsonPrimitive -> if (json.isString) json.content else json.double
        else -> error("Not an answer: $json")
    }

    @Test
    fun `answers the same as the server`() {
        val cases = Json.parseToJsonElement(javaClass.getResource("/rules.json")!!.readText()).jsonObject
        var checked = 0
        for ((rule, list) in cases) for (case in list.jsonArray) {
            val (input, expected) = case.jsonArray
            assertEquals(read(expected), plain(run(rule, input.jsonArray)), "$rule$input")
            checked++
        }
        assertTrue(checked > 100)
    }

    @Test
    fun `is not broken by what cannot be read`() {
        for (odd in listOf("", "2026", "2026-13", "2026-1é", "2026-12~99", "áéíóú", "2026-02-30")) {
            assertEquals("", monthAt(odd, 1))
            assertEquals(odd, shiftMonth(odd, 1))
            assertEquals(emptyList(), rangeOf(odd))
            assertEquals(odd, formatDay(odd, "2026-12-29"))
            assertEquals(0, daysLeft(odd, "2026-12-29"))
            assertEquals(odd, nextDay(5, odd))
        }
        assertEquals(0, goalPercent(5, 0))
        assertEquals(emptyList(), splitSalary(5, emptyList()))
    }
}
