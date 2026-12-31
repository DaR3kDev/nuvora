package com.dar3kdev.nuvora.feature.salary

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.SalaryPlan

/** How the salary is shared out now, while it is being changed. */
class SalaryViewModel(link: AppLink, now: Month) : FeatureViewModel<SalaryMonth>(link, Questions.salary(now), forForm = true) {
    fun save(plan: SalaryPlan, onSaved: () -> Unit) = change("Reparto guardado", onSaved) { save(plan) }

    fun delete(onDeleted: () -> Unit) = change("Reparto eliminado", onDeleted) { deleteSalaryPlan() }
}
