package com.dar3kdev.nuvora.feature.categories

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.Deletion
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.IconChoices
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.design.categoryIcon
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.CategoryInput
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.SalaryPart
import com.dar3kdev.nuvora.domain.rules.checkCategory
import com.dar3kdev.nuvora.domain.rules.suggestIcon
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import com.dar3kdev.nuvora.navigation.Screen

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
            write(if (record.isNew) "Categoría creada: ${input.name}" else "Categoría actualizada", onBack) { save(record, input) }
        },
        onBack = onBack,
        deletion = if (record.isNew) null else Deletion("¿Eliminar «${category?.name}»?", "Solo se puede si no tiene movimientos.") {
            write("Categoría eliminada", onBack) { deleteCategory(record.id) }
        },
    ) {
        TextField("Nombre", name, { name = it }, max = 40, example = "Ej. Mascotas", focused = record.isNew)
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
