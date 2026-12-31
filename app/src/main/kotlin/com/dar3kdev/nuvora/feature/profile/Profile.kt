package com.dar3kdev.nuvora.feature.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.BuildConfig
import com.dar3kdev.nuvora.design.Avatar
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Confirm
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.navigation.Screen

private class Option(val icon: Int, val title: String, val screen: Screen, val state: String? = null)

@Composable
fun ProfileScreen(
    user: User,
    locked: Boolean,
    newVersion: String?,
    waiting: Boolean,
    onOpen: (Screen) -> Unit,
    onSignOut: () -> Unit,
    onBack: () -> Unit,
) {
    var leaving by remember { mutableStateOf(false) }
    val groups = listOf(
        "Tu Nuvora" to listOf(
            Option(Icons.Help, "Cómo funciona", Screen.Help),
            Option(Icons.Palette, "Personalizar", Screen.Personalize),
            Option(Icons.Bell, "Recordatorios", Screen.Reminders),
            Option(Icons.Widget, "Widgets", Screen.Widgets),
            Option(Icons.Update, "Actualizar Nuvora", Screen.Update, newVersion?.let { "Nueva: $it" }),
        ),
        "Tu dinero" to listOf(
            Option(Icons.Calendar, "Inicio del mes", Screen.MonthStart, "Día ${user.monthStart ?: 1}"),
            Option(Icons.Salary, "Reparto del salario", Screen.Salary),
            Option(Icons.Budget, "Presupuestos", Screen.Budgets),
            Option(Icons.Debt, "Deudas y préstamos", Screen.Debts),
            Option(Icons.Repeat, "Movimientos que se repiten", Screen.RecurringList),
            Option(Icons.Category, "Categorías", Screen.Categories),
            Option(Icons.Report, "Resumen del mes", Screen.MonthSummary),
            Option(Icons.Compare, "Comparar meses", Screen.Compare),
        ),
        "Seguridad y datos" to listOf(
            Option(Icons.Lock, "Bloqueo de la app", Screen.Security, if (locked) "Activado" else "Desactivado"),
            Option(Icons.Key, "Contraseña", Screen.Password),
            Option(Icons.Rescue, "Código de recuperación", Screen.RecoveryCode),
            Option(Icons.Devices, "Dispositivos", Screen.Devices),
            Option(Icons.Import, "Importar movimientos", Screen.ImportData),
            Option(Icons.Download, "Descargar datos", Screen.ExportData),
            Option(Icons.Trash, "Eliminar cuenta", Screen.DeleteAccount),
        ),
    )
    Page("Perfil", onBack) {
        Row(Modifier, Arrangement.spacedBy(16.dp), Alignment.CenterVertically) {
            Avatar(user.name, user.image, 64.dp)
            Column(Modifier.weight(1f)) {
                Text(user.name, maxLines = 2, style = MaterialTheme.typography.titleLarge)
                user.username?.let { Quiet(it) }
                user.since?.let { Quiet("Desde ${Month.of(it, 1).title.lowercase()}") }
            }
            SymbolButton(Icons.Edit, "Editar perfil") { onOpen(Screen.ProfileEditor) }
        }
        for ((title, options) in groups) {
            Part(title) {
                CardBox {
                    for (one in options) MoneyRow(one.title, one.state, icon = one.icon, amountColor = MaterialTheme.colorScheme.onSurfaceVariant) { onOpen(one.screen) }
                }
            }
        }
        SecondButton("Cerrar sesión", Modifier.fillMaxWidth()) { leaving = true }
        Quiet("Nuvora ${BuildConfig.VERSION_NAME}", Modifier.align(Alignment.CenterHorizontally))
    }
    if (leaving) {
        Confirm(
            "¿Cerrar la sesión?",
            if (waiting) "Lo que falta por enviar se queda en este teléfono hasta que vuelvas a entrar."
            else "Tus datos siguen guardados en tu cuenta.",
            "Cerrar sesión", { leaving = false }, onSignOut,
        )
    }
}
