package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.core.Category
import com.dar3kdev.nuvora.core.CategoryInput
import com.dar3kdev.nuvora.core.MovementType
import com.dar3kdev.nuvora.core.SalaryPart
import com.dar3kdev.nuvora.rules.checkCategory
import com.dar3kdev.nuvora.rules.suggestIcon

@Composable
fun CategoriesScreen(categories: List<Category>, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    Page("Categorías", onBack) {
        for ((title, type) in listOf("Gastos" to MovementType.Expense, "Ingresos" to MovementType.Income)) {
            val own = categories.filter { it.type == type }
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Title(title)
                if (own.isEmpty()) Quiet("No hay categorías de este tipo.")
                else CardBox {
                    for (one in own) {
                        MoneyRow(one.name, null, icon = categoryIcon(one.icon)) { onOpen(Screen.CategoryEditor(one.id)) }
                    }
                }
            }
        }
        SecondButton("Crear categoría") { onOpen(Screen.CategoryEditor()) }
    }
}

/** `parts` are the ones of the salary, if it is shared out. */
@Composable
fun CategoryEditor(category: Category?, parts: List<SalaryPart>, form: FormState, write: Write, onBack: () -> Unit) {
    val record = rememberRecord(category?.id)
    var name by rememberSaveable { mutableStateOf(category?.name.orEmpty()) }
    var type by rememberSaveable { mutableStateOf(category?.type ?: MovementType.Expense) }
    var partId by rememberSaveable { mutableStateOf(category?.salaryPartId) }
    // The name of a new one brings its icon, until the person picks another.
    var picked by rememberSaveable { mutableStateOf(category?.icon) }
    val icon = picked ?: suggestIcon(name) ?: "other"
    val expense = type == MovementType.Expense
    FormPage(
        if (record.isNew) "Nueva categoría" else "Editar categoría",
        form,
        problem = checkCategory(name),
        onSave = {
            val input = CategoryInput(name.trim(), type, icon, partId.takeIf { expense })
            write(if (record.isNew) "Categoría creada" else "Categoría actualizada", onBack) { save(record, input) }
        },
        onBack = onBack,
        deletion = if (record.isNew) null else Deletion("¿Eliminar «${category?.name}»?", "Solo se puede si no tiene movimientos.") {
            write("Categoría eliminada", onBack) { deleteCategory(record.id) }
        },
    ) {
        TextField("Nombre", name, { name = it }, max = 40, focused = record.isNew)
        Choices("Tipo") {
            Choice("Gasto", expense) { type = MovementType.Expense }
            Choice("Ingreso", !expense) { type = MovementType.Income }
        }
        if (expense && parts.isNotEmpty()) {
            Choices("Parte del salario", "De dónde salen estos gastos en el reparto de tu salario.") {
                Choice("Ninguna", partId == null) { partId = null }
                for (one in parts) Choice(one.name, one.id == partId) { partId = one.id }
            }
        }
        IconChoices(icon) { picked = it }
    }
}

@Composable
fun IconChoices(chosen: String, icons: Map<String, SavedIcon> = categoryIcons, onChoose: (String) -> Unit) {
    val colors = MaterialTheme.colorScheme
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Quiet("Icono")
        FlowRow(
            Modifier.selectableGroup(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            for ((name, look) in icons) {
                val selected = name == chosen
                Surface(
                    shape = ControlShape,
                    color = colors.surface,
                    border = if (selected) BorderStroke(1.5.dp, colors.onSurface) else null,
                    modifier = Modifier.size(48.dp).clip(ControlShape)
                        .selectable(selected, role = Role.RadioButton) { onChoose(name) }
                        .semantics { contentDescription = look.label },
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Symbol(look.icon, if (selected) colors.onSurface else colors.onSurfaceVariant)
                    }
                }
            }
        }
    }
}
