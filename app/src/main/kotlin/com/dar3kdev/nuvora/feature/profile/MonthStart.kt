package com.dar3kdev.nuvora.feature.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.ControlShape
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.domain.Month
import java.time.LocalDate

@Composable
fun MonthStartScreen(start: Int, form: FormState, onSave: (day: Int) -> Unit, onBack: () -> Unit) {
    var day by rememberSaveable { mutableIntStateOf(start) }
    val month = Month.of(LocalDate.now(), day)
    val colors = MaterialTheme.colorScheme
    FormPage(
        "Inicio del mes",
        form,
        problem = null,
        onSave = { onSave(day) },
        onBack = onBack,
    ) {
        Text("Si te pagan el 25, por ejemplo, tu mes puede ir del 25 al 24. Así ves lo que gastas de cada pago en un solo lugar.")
        Column(Modifier.selectableGroup(), Arrangement.spacedBy(4.dp)) {
            Quiet("Día en que empieza")
            for (row in (1..31).chunked(7)) {
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    for (one in row) {
                        val chosen = one == day
                        Surface(
                            shape = ControlShape,
                            color = if (chosen) colors.onSurface else colors.surface,
                            modifier = Modifier.weight(1f).clip(ControlShape)
                                .selectable(chosen, role = Role.RadioButton) { day = one }
                                .semantics { contentDescription = "Día $one" },
                        ) {
                            Box(Modifier.heightIn(min = 44.dp), Alignment.Center) {
                                Text("$one", color = if (chosen) colors.surface else colors.onSurface)
                            }
                        }
                    }
                    repeat(7 - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
        CardBox {
            Column(Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                Quiet("Este mes sería")
                Text(month.title, style = MaterialTheme.typography.titleLarge)
                Quiet(month.range ?: "Como en el calendario")
            }
        }
        if (day > 28) Quiet("En los meses más cortos empieza el último día.")
        Quiet(
            "Si a veces te pagan antes, elige el día más temprano. Cambian Inicio, Movimientos, presupuestos, reparto y " +
                "comparaciones, también en los meses que ya pasaron. Tus movimientos no se tocan.",
        )
    }
}
