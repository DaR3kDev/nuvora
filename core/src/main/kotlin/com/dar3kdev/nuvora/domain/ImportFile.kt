package com.dar3kdev.nuvora.domain

import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.text.Normalizer
import java.time.DateTimeException
import java.time.LocalDate
import kotlinx.serialization.Serializable

// How the file of a bank, a spreadsheet or another app becomes movements.

const val MAX_FILE_BYTES = 2_000_000
const val MAX_FILE_ROWS = 5000
private const val MAX_AMOUNT = 999_999_999_999

/** What each column can be, with the names seen in files, from the most to the least exact. */
enum class Column(val label: String, internal vararg val names: String) {
    Date("Fecha", "fecha", "date", "dia"),
    Amount("Valor", "valor", "monto", "importe", "amount", "cantidad", "total"),
    Debit("Débitos o salidas", "debito", "cargo", "retiro", "salida", "gasto", "debit", "egreso"),
    Credit("Créditos o entradas", "credito", "abono", "deposito", "entrada", "ingreso", "credit"),
    Type("Tipo (gasto o ingreso)", "tipo", "type", "naturaleza"),
    Category("Categoría", "categoria", "category"),
    Account("Cuenta", "cuenta", "account", "billetera"),
    Note(
        "Nota o descripción",
        "nota", "descripcion", "concepto", "detalle", "description", "note", "referencia", "comercio",
    ),
}

/** The position of each one, for those the file has. */
typealias Columns = Map<Column, Int>

class Table(val headers: List<String>, val rows: List<List<String>>, val columns: Columns)

/** Spanish letters without accents nor capitals, to compare names. */
fun fold(text: String): String =
    Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}"), "").trim().lowercase()

/** Excel and many banks still save files in the old encoding of Windows. */
fun decode(bytes: ByteArray): String = try {
    "${Charsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes))}"
} catch (_: CharacterCodingException) {
    String(bytes, charset("windows-1252"))
}

/** The cells of a CSV. A quoted one can have separators, line breaks and doubled quotes. */
private fun split(text: String, separator: Char): List<List<String>> {
    val rows = mutableListOf<List<String>>()
    var row = mutableListOf<String>()
    val cell = StringBuilder()
    var quoted = false
    fun endCell() {
        row += "$cell".trim()
        cell.clear()
    }
    fun endRow() {
        endCell()
        if (row.any(String::isNotEmpty)) rows += row
        row = mutableListOf()
    }
    var at = 0
    while (at < text.length) {
        val letter = text[at]
        when {
            quoted && letter != '"' -> cell.append(letter)
            quoted && text.getOrNull(at + 1) == '"' -> {
                cell.append('"')
                at++
            }
            quoted -> quoted = false
            letter == '"' && cell.isBlank() -> {
                quoted = true
                cell.clear()
            }
            letter == separator -> endCell()
            letter == '\n' -> endRow()
            letter != '\r' -> cell.append(letter)
        }
        at++
    }
    endRow()
    return rows
}

/** How many rows have the same number of cells, when it is more than one. */
private fun regularity(rows: List<List<String>>): Int =
    rows.map { it.size }.filter { it > 1 }.groupingBy { it }.eachCount().values.maxOrNull() ?: 0

private fun findColumns(cells: List<String>): Columns {
    val headers = cells.map(::fold)
    val columns = mutableMapOf<Column, Int>()
    for (column in Column.entries) {
        fun find(matches: (String, String) -> Boolean) = column.names.firstNotNullOfOrNull { name ->
            headers.indices.find { it !in columns.values && matches(headers[it], name) }
        }
        val at = find { header, name -> header == name || header == "${name}s" } ?: find(String::startsWith)
        if (at != null) columns[column] = at
    }
    return columns
}

private val money = listOf(Column.Amount, Column.Debit, Column.Credit)

/** Banks write their name, the account and the dates before the table. */
private const val LAST_HEADER = 25

/** The table of a file, or nothing when it does not have one. */
fun readTable(text: String): Table? {
    val clean = text.removePrefix("\uFEFF")
    val rows = listOf(';', '\t', '|', ',').map { split(clean, it) }.maxBy(::regularity)
    if (regularity(rows) < 2) return null
    var start = rows.take(LAST_HEADER).indexOfFirst { cells ->
        val columns = findColumns(cells)
        Column.Date in columns && money.any(columns::contains)
    }
    // Without names that are known, the person says what each column is.
    if (start < 0) start = rows.indexOfFirst { it.size > 1 }
    val first = rows[start]
    // It starts with a movement and not with names.
    if (first.any { Regex("^\\d{1,4}[-/.]\\d{1,2}[-/.]\\d{1,4}").containsMatchIn(it) }) {
        val headers = first.mapIndexed { index, cell -> "Columna ${index + 1}: ${cell.take(20)}" }
        return Table(headers, rows.drop(start), emptyMap())
    }
    val headers = first.mapIndexed { index, name -> name.ifEmpty { "Columna ${index + 1}" } }
    return Table(headers, rows.drop(start + 1), findColumns(first))
}

/** Whole pesos with their sign, or nothing. Reads "$ 1.234.567,89", "1,234,567.89" and "(5.000)". */
fun readAmount(text: String): Long? {
    val digits = text.filter { it in '0'..'9' || it == '.' || it == ',' }
    if (digits.none { it in '0'..'9' }) return null
    // Only one or two digits after the last mark are cents. Three are thousands.
    val cents = Regex("[.,](\\d{1,2})$").find(digits)
    val whole = digits.substring(0, cents?.range?.first ?: digits.length).filter { it in '0'..'9' }
    // More figures than fit are still too many.
    val pesos = if (whole.isEmpty()) 0 else whole.toLongOrNull()?.coerceAtMost(MAX_AMOUNT + 1) ?: (MAX_AMOUNT + 1)
    val amount = pesos + if ((cents?.groupValues?.get(1)?.first() ?: '0') >= '5') 1 else 0
    val negative = Regex("^\\s*\\(.*\\)\\s*$|^[^\\d]*[-−]|[-−]\\s*$").containsMatchIn(text)
    return if (negative) -amount else amount
}

private class DateParts(val year: String, val a: Int, val b: Int, val yearFirst: Boolean)

/** Numbers of a date and the order they come in: the year first or last. */
private fun dateParts(text: String): DateParts? {
    val clean = text.trim()
    val first = Regex("^(\\d{4})(\\d{2})(\\d{2})$").find(clean)
        ?: Regex("^(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})(?!\\d)").find(clean)
    if (first != null) return first.destructured.let { (year, a, b) -> DateParts(year, a.toInt(), b.toInt(), true) }
    val last = Regex("^(\\d{1,2})[-/.](\\d{1,2})[-/.](\\d{4}|\\d{2})(?!\\d)").find(clean) ?: return null
    return last.destructured.let { (a, b, year) -> DateParts(if (year.length == 2) "20$year" else year, a.toInt(), b.toInt(), false) }
}

/** YYYY-MM-DD, or nothing. In Colombia the day goes before the month. */
fun readDay(text: String, monthFirst: Boolean = false): String? {
    val parts = dateParts(text) ?: return null
    val (month, day) = if (parts.yearFirst || monthFirst) parts.a to parts.b else parts.b to parts.a
    val year = parts.year.toInt()
    if (year !in 2000..2099) return null
    return try {
        "${LocalDate.of(year, month, day)}"
    } catch (_: DateTimeException) {
        null
    }
}

/** A whole file writes its dates the same way, so one "01/25/2026" tells about all of them. */
private fun writesMonthFirst(dates: List<String>): Boolean {
    val parts = dates.mapNotNull(::dateParts).filterNot(DateParts::yearFirst)
    return parts.any { it.b > 12 } && parts.none { it.a > 12 }
}

private fun readType(text: String): MovementType? {
    val word = fold(text)
    return when {
        // Of the file that Nuvora downloads: they move money, but are neither one nor the other.
        Regex("cajita|^abono (pagado|recibido)|^prestamo|^transferencia").containsMatchIn(word) -> null
        Regex("^(ingreso|credito|abono|entrada|deposito|income|credit|cr?$)").containsMatchIn(word) -> MovementType.Income
        Regex("^(gasto|egreso|debito|cargo|salida|retiro|compra|expense|debit|db?$)").containsMatchIn(word) -> MovementType.Expense
        else -> null
    }
}

/** What the person says when the file does not. */
@Serializable
data class ImportChoices(
    /** For the rows that do not name one of theirs. */
    val accountId: String = "",
    val expenseCategoryId: String = "",
    val incomeCategoryId: String = "",
    /** What amounts without a sign are, when nothing else in the file says it. */
    val unsigned: MovementType = MovementType.Expense,
)

@Serializable
data class ImportedRow(
    val type: MovementType,
    val amount: Long,
    val date: String,
    val note: String,
    val accountId: String,
    val categoryId: String,
    /** How many rows like this one came before in the file. */
    val copy: Int = 0,
)

class ImportPlan(
    val rows: List<ImportedRow>,
    /** Why some rows are left out, and how many for each reason. */
    val skipped: Map<String, Int>,
    /** Types with rows whose category is still to be chosen or was chosen for them. */
    val uncategorized: Set<MovementType>,
    /** Whether some row does not name its account. */
    val needsAccount: Boolean,
    /** Whether the file does not say what is an income and what an expense. */
    val isUnsigned: Boolean,
)

private class Unreadable(override val message: String) : Exception(message)

fun toMovements(
    table: Table,
    columns: Columns,
    accounts: List<Account>,
    categories: List<Category>,
    choices: ImportChoices,
): ImportPlan {
    fun List<String>.cell(column: Column) = columns[column]?.let(::getOrNull).orEmpty()
    val monthFirst = writesMonthFirst(table.rows.map { it.cell(Column.Date) })
    val isUnsigned = listOf(Column.Type, Column.Debit, Column.Credit).none(columns::contains) &&
        table.rows.none { (readAmount(it.cell(Column.Amount)) ?: 0) < 0 }

    fun moneyOf(row: List<String>): Pair<MovementType, Long> {
        val debit = readAmount(row.cell(Column.Debit)) ?: 0
        val credit = readAmount(row.cell(Column.Credit)) ?: 0
        val amount = readAmount(row.cell(Column.Amount)) ?: 0
        return when {
            debit != 0L -> MovementType.Expense to Math.abs(debit)
            credit != 0L -> MovementType.Income to Math.abs(credit)
            amount == 0L -> throw Unreadable("Sin un valor que se pueda leer")
            // Transfers and pockets of the file that Nuvora itself downloads.
            Column.Type in columns -> (
                readType(row.cell(Column.Type)) ?: throw Unreadable("No dice si es un gasto o un ingreso")
                ) to Math.abs(amount)
            isUnsigned -> choices.unsigned to amount
            else -> (if (amount < 0) MovementType.Expense else MovementType.Income) to Math.abs(amount)
        }
    }

    val rows = mutableListOf<ImportedRow>()
    val skipped = linkedMapOf<String, Int>()
    val uncategorized = mutableSetOf<MovementType>()
    var needsAccount = false
    val seen = mutableMapOf<ImportedRow, Int>()
    for (row in table.rows) {
        try {
            val date = readDay(row.cell(Column.Date), monthFirst) ?: throw Unreadable("Sin una fecha que se pueda leer")
            val (type, amount) = moneyOf(row)
            if (amount > MAX_AMOUNT) throw Unreadable("El valor es demasiado grande")
            val accountName = fold(row.cell(Column.Account))
            val account = accounts.find { accountName.isNotEmpty() && fold(it.name) == accountName }
            if (account == null) needsAccount = true
            val categoryName = fold(row.cell(Column.Category))
            val category = categories.find { it.type == type && categoryName.isNotEmpty() && fold(it.name) == categoryName }
            if (category == null) uncategorized += type
            // The mark that keeps spreadsheets from running a text as a formula.
            val note = row.cell(Column.Note).replace(Regex("^'(?=[=+\\-@])"), "").replace(Regex("\\s+"), " ").take(120).trim()
            val chosen = if (type == MovementType.Expense) choices.expenseCategoryId else choices.incomeCategoryId
            val movement = ImportedRow(type, amount, date, note, account?.id ?: choices.accountId, category?.id ?: chosen)
            // The category does not tell two of them apart, neither for the server.
            val key = movement.copy(categoryId = "")
            val copy = seen.getOrDefault(key, 0)
            seen[key] = copy + 1
            rows += movement.copy(copy = copy)
        } catch (reason: Unreadable) {
            skipped.merge(reason.message, 1, Int::plus)
        }
    }
    return ImportPlan(rows, skipped, uncategorized, needsAccount, isUnsigned)
}

/** What the person still has to choose before importing, if anything. */
fun missingIn(plan: ImportPlan, columns: Columns, chosen: ImportChoices): String? = when {
    Column.Date !in columns -> "Elige cuál columna es la fecha"
    money.none(columns::contains) -> "Elige cuál columna es el valor"
    plan.rows.isEmpty() -> "Ninguna fila se puede importar. Revisa las columnas"
    plan.needsAccount && chosen.accountId.isEmpty() -> "Elige una cuenta"
    MovementType.Expense in plan.uncategorized && chosen.expenseCategoryId.isEmpty() -> "Elige una categoría para los gastos"
    MovementType.Income in plan.uncategorized && chosen.incomeCategoryId.isEmpty() -> "Elige una categoría para los ingresos"
    else -> null
}
