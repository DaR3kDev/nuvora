package com.dar3kdev.nuvora.feature.salary

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.Landscape
import com.dar3kdev.nuvora.design.Line
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.MonthPicker
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.Scenery
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.Missing
import com.dar3kdev.nuvora.feature.shared.PartProgress
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.navigation.Screen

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
                "Elegir el reparto", { Landscape(Scenery.Valley) }, edit,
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
