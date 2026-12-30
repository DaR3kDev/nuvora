package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.core.Category
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.PartKind
import com.dar3kdev.nuvora.core.PartStatus
import com.dar3kdev.nuvora.core.Pocket
import com.dar3kdev.nuvora.core.PocketStatus
import com.dar3kdev.nuvora.core.SalaryMonth
import com.dar3kdev.nuvora.core.SalaryPart
import com.dar3kdev.nuvora.core.SalaryPlan
import com.dar3kdev.nuvora.rules.checkPlan
import com.dar3kdev.nuvora.rules.formatMoney
import com.dar3kdev.nuvora.rules.formatPercent
import com.dar3kdev.nuvora.rules.parsePercent
import com.dar3kdev.nuvora.rules.splitSalary
import com.dar3kdev.nuvora.rules.sumPercents
import java.util.UUID
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Composable
fun SalaryScreen(
    month: Month,
    salary: Asked<SalaryMonth>,
    onMonth: (Month) -> Unit,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
) {
    val edit = { onOpen(Screen.SalaryEditor) }
    val data = salary.value
    Page("Reparto del salario", onBack) {
        if (data != null && data.plan == null) {
            Empty(
                "Reparte tu salario",
                "Pon las partes que quieras, como gastos personales, una moto o dinero disponible. Nuvora te dirá cómo va cada una.",
                "Elegir el reparto", edit,
            )
            return@Page
        }
        Column {
            MonthPicker(month, true, onMonth)
            if (data != null) {
                Quiet(
                    if (data.total > 0) "Repartes ${money(data.total)}" + if (data.plan?.salary == null) " de ingresos del mes" else " de salario"
                    else "Aún no hay ingresos este mes. Registra tu salario o escríbelo en el reparto para saber cuánto aportar a cada parte.",
                )
            }
        }
        if (data == null) {
            Missing(salary)
            return@Page
        }
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            for (part in data.parts) {
                CardBox {
                    PartProgress(part, Modifier.padding(horizontal = 16.dp, vertical = 12.dp))
                    if (part.pocketed > 0) Line("Pasado a cajitas", money(part.pocketed))
                    for (one in part.categories) Line(one.name, money(one.total))
                }
            }
        }
        val rest = data.unassigned
        if (rest.used != 0L) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Title("Sin clasificar")
                Quiet("${money(rest.used)} no cuentan en ninguna parte. Toca cada categoría o cajita para elegir la suya.")
                CardBox {
                    for (one in rest.categories) {
                        MoneyRow(one.name, money(one.total)) { onOpen(Screen.CategoryEditor(one.id)) }
                    }
                    if (rest.pocketed > 0) MoneyRow("Pasado a cajitas", money(rest.pocketed), onClick = edit)
                }
            }
        }
        SecondButton("Cambiar el reparto", onClick = edit)
    }
}

/** How a part is going, in a few words. */
fun leftOf(part: PartStatus, money: (Long) -> String): String = when {
    part.assigned == 0L && part.used == 0L -> "Sin dinero asignado"
    part.kind == PartKind.Save -> if (part.left <= 0) "Meta cumplida" else "Faltan ${money(part.left)}"
    part.exceeded -> "Te pasaste por ${money(-part.left)}"
    else -> "Quedan ${money(part.left)}"
}

/** What to put in this part, or spend from it, and how the month is going. */
@Composable
fun PartProgress(part: PartStatus, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val saves = part.kind == PartKind.Save
    val text = leftOf(part, amounts(LocalPreferences.current.hideAmounts))
    Column(modifier.fillMaxWidth().semantics(mergeDescendants = true) {}, Arrangement.spacedBy(8.dp)) {
        Row(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            Text(part.name, Modifier.weight(1f))
            Text(
                text,
                color = if (part.exceeded) colors.error else colors.onSurface,
                style = MaterialTheme.typography.labelLarge,
            )
        }
        Bar(part.part, if (part.exceeded) colors.error else colors.primary)
        Quiet("${if (saves) "Llevas" else "Gastaste"} ${money(part.used)} de ${money(part.assigned)} al mes")
    }
}

/** A part while it is being written: its percentage is still text. */
@Serializable
private data class Draft(
    val id: String = "${UUID.randomUUID()}",
    val name: String = "",
    val percent: String = "",
    val kind: PartKind = PartKind.Spend,
    val categoryIds: List<String> = emptyList(),
    val pocketId: String? = null,
)

private val draftSaver = Saver<List<Draft>, String>(
    save = { Json.encodeToString(it) },
    restore = { Json.decodeFromString<List<Draft>>(it) },
)

private const val MAX_PARTS = 10

/** Starting points. Everything in them can be renamed, changed or removed. */
private val templates = listOf("50/30/20", "60/20/20", "70/20/10", "Desde cero")

private fun fromTemplate(template: String, categories: List<Category>): List<Draft> {
    // The names of the categories that Nuvora creates by itself.
    fun ids(vararg names: String) = categories.filter { it.name in names }.map(Category::id)
    val (needs, wants, savings) = template.split('/').takeIf { it.size == 3 } ?: return listOf(Draft())
    return listOf(
        Draft(name = "Necesidades", percent = needs, categoryIds = ids("Mercado", "Transporte", "Vivienda", "Servicios", "Salud")),
        Draft(name = "Deseos", percent = wants, categoryIds = ids("Restaurantes", "Otros gastos")),
        Draft(name = "Ahorro y deudas", percent = savings, kind = PartKind.Save),
    )
}

@Composable
fun SalaryEditor(
    plan: SalaryPlan?,
    /** Of this month. It gives the amounts when there is no fixed salary. */
    income: Long,
    /** Only of expenses. */
    categories: List<Category>,
    pockets: List<Pocket>,
    form: FormState,
    write: Write,
    onBack: () -> Unit,
) {
    var salary by rememberSaveable { mutableLongStateOf(plan?.salary ?: 0) }
    var template by rememberSaveable { mutableStateOf(templates[0]) }
    var parts by rememberSaveable(stateSaver = draftSaver) {
        mutableStateOf(
            plan?.parts?.map { Draft(it.id, it.name, formatPercent(it.percent), it.kind, it.categoryIds, it.pocketId) }
                ?: fromTemplate(templates[0], categories),
        )
    }
    var openId by rememberSaveable { mutableStateOf<String?>(null) }
    val written = parts.map { parsePercent(it.percent) }
    val percents = written.map { one -> one?.takeIf { it in 0.0..100.0 } ?: 0.0 }
    val total = if (salary > 0) salary else income
    val amounts = splitSalary(total, percents)
    val shared = sumPercents(percents)
    FormPage(
        "Reparto del salario",
        form,
        problem = checkPlan(parts.map(Draft::name), written),
        onSave = {
            val saved = SalaryPlan(
                salary.takeIf { it > 0 },
                parts.zip(percents) { part, percent ->
                    // Only savings count the money of a pocket.
                    val pocketId = part.pocketId.takeIf { part.kind == PartKind.Save }
                    SalaryPart(part.id, part.name.trim(), percent, part.kind, part.categoryIds, pocketId)
                },
            )
            write("Reparto guardado", onBack) { save(saved) }
        },
        onBack = onBack,
        deletion = if (plan == null) null else Deletion(
            "¿Eliminar el reparto?", "Se borran sus partes. Tus movimientos y cajitas se quedan igual.",
        ) { write("Reparto eliminado", onBack) { deleteSalaryPlan() } },
    ) {
        MoneyField(
            "Salario al mes (opcional)", salary, { salary = it }, large = true,
            hint = "Si lo dejas vacío, se reparten los ingresos que registres cada mes",
        )
        if (plan == null) {
            Choices("Empezar con", "Luego cambias los nombres, agregas o quitas partes.") {
                for (one in templates) {
                    Choice(one, one == template) {
                        template = one
                        parts = fromTemplate(one, categories)
                        openId = parts.singleOrNull()?.id
                    }
                }
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Title("Tus partes cada mes")
            parts.forEachIndexed { index, part ->
                val open = openId == part.id
                CardBox {
                    MoneyRow(
                        part.name.trim().ifEmpty { "Parte nueva" },
                        if (total > 0) formatMoney(amounts[index]) else null,
                        detail = "${formatPercent(percents[index])} %, ${part.kind.label.lowercase()}",
                    ) { openId = if (open) null else part.id }
                    if (open) {
                        PartFields(
                            part, parts, categories, pockets, amounts[index].takeIf { total > 0 },
                            onChange = { next ->
                                // Each category goes in only one part: it is taken from the one that had it.
                                val moved = next.categoryIds - part.categoryIds.toSet()
                                parts = parts.map {
                                    if (it.id == next.id) next else it.copy(categoryIds = it.categoryIds - moved.toSet())
                                }
                            },
                            onRemove = { parts = parts - part },
                        )
                    }
                }
            }
            if (parts.size < MAX_PARTS) {
                SecondButton("Agregar otra parte") {
                    val part = Draft()
                    parts = parts + part
                    openId = part.id
                }
            }
            when {
                shared > 100 -> ErrorText(
                    "Las partes suman ${formatPercent(shared)} %. Baja ${formatPercent(shared - 100)} % para poder guardar.",
                )
                shared == 100.0 -> Quiet("Repartiste el 100 %")
                else -> {
                    val left = if (total > 0) ": ${formatMoney(total - amounts.sum())}" else ""
                    Quiet("Repartiste el ${formatPercent(shared)} %. Queda ${formatPercent(100 - shared)} % libre$left.")
                }
            }
        }
    }
}

@Composable
private fun PartFields(
    part: Draft,
    parts: List<Draft>,
    categories: List<Category>,
    pockets: List<Pocket>,
    amount: Long?,
    onChange: (Draft) -> Unit,
    onRemove: () -> Unit,
) {
    val saves = part.kind == PartKind.Save
    val others = parts.filter { it.id != part.id && it.kind == PartKind.Save }
    val taken = others.mapNotNull(Draft::pocketId)
    val free = pockets.filter { it.id == part.pocketId || (it.status != PocketStatus.Archived && it.id !in taken) }
    Column(Modifier.padding(16.dp), Arrangement.spacedBy(16.dp)) {
        TextField("Nombre", part.name, { onChange(part.copy(name = it)) }, max = 30)
        TextField(
            "Porcentaje del salario", part.percent, { onChange(part.copy(percent = it)) }, max = 5, decimal = true,
            hint = if (amount == null) "Escribe arriba tu salario para ver cuánto es al mes"
            else "${if (saves) "Debes aportar" else "Puedes gastar"} ${formatMoney(amount)} cada mes",
        )
        Choices("Para qué es", if (saves) "Nuvora te dice cuánto te falta." else "Nuvora te avisa si te pasas.") {
            for (one in PartKind.entries) Choice(one.label, one == part.kind) { onChange(part.copy(kind = one)) }
        }
        if (saves) {
            val hint = when {
                pockets.isEmpty() -> "Crea una cajita y pasa el dinero a ella: así se llena esta parte."
                part.pocketId == null && others.any { it.pocketId == null } ->
                    "Hay otra parte de ahorro sin cajita. Elige una para saber cuál se llena."
                else -> "Lo que pases a la cajita llena esta parte."
            }
            Choices("Cajita", hint) {
                if (pockets.isNotEmpty()) {
                    Choice("Las que no estén en otra parte", part.pocketId == null) { onChange(part.copy(pocketId = null)) }
                }
                for (one in free) Choice(one.name, one.id == part.pocketId) { onChange(part.copy(pocketId = one.id)) }
            }
        }
        if (categories.isNotEmpty()) {
            Choices("Gastos que cuentan aquí (opcional)", "Cada categoría va en una sola parte. Si estaba en otra, pasa a esta.") {
                for (one in categories) {
                    val on = one.id in part.categoryIds
                    FilterChip(
                        on,
                        {
                            val ids = if (on) part.categoryIds - one.id else part.categoryIds + one.id
                            onChange(part.copy(categoryIds = ids))
                        },
                        { Text(one.name) },
                        leadingIcon = if (on) ({ Symbol(Icons.Check, size = 18.dp) }) else null,
                        shape = ControlShape,
                    )
                }
            }
        }
        if (parts.size > 1) SecondButton("Quitar esta parte", onClick = onRemove)
    }
}
