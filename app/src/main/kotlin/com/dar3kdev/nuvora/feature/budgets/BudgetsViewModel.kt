package com.dar3kdev.nuvora.feature.budgets

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.rules.formatMoney

/** The budgets of now, while one of them is being written. */
class BudgetsViewModel(link: AppLink, now: Month) :
    FeatureViewModel<List<Budget>>(link, Questions.budgets(now), forForm = true) {
    fun save(categoryId: String, limit: Long, isNew: Boolean, onSaved: () -> Unit) =
        change(if (isNew) "Presupuesto creado: ${formatMoney(limit)} al mes" else "Presupuesto actualizado", onSaved) {
            saveBudget(categoryId, limit)
        }

    fun delete(categoryId: String, onDeleted: () -> Unit) =
        change("Presupuesto eliminado", onDeleted) { deleteBudget(categoryId) }
}
