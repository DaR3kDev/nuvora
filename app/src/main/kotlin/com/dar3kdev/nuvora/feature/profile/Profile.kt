package com.dar3kdev.nuvora.feature.profile

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.BuildConfig
import com.dar3kdev.nuvora.design.Avatar
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Confirm
import com.dar3kdev.nuvora.design.ControlShape
import com.dar3kdev.nuvora.design.Drawing
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.drawingGroups
import com.dar3kdev.nuvora.domain.Device
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.feature.shared.PasswordField
import com.dar3kdev.nuvora.feature.shared.UserField
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.shared.checkNewPassword
import com.dar3kdev.nuvora.feature.shared.checkUsername
import com.dar3kdev.nuvora.navigation.Screen
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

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

@Composable
fun ProfileEditor(user: User, form: FormState, account: Write, onBack: () -> Unit) {
    var name by rememberSaveable { mutableStateOf(user.name) }
    var username by rememberSaveable { mutableStateOf(user.username.orEmpty()) }
    var image by rememberSaveable { mutableStateOf(user.image) }
    val named = user.username != null
    FormPage(
        "Editar perfil",
        form,
        problem = when {
            name.isBlank() -> "Escribe tu nombre."
            // Once chosen it can change, but not be left empty.
            named || username.isNotBlank() -> checkUsername(username)
            else -> null
        },
        onSave = {
            val changed = username.trim().takeIf { it.isNotEmpty() && it != user.username }
            account("Perfil actualizado", onBack) { updateProfile(name.trim(), changed, image) }
        },
        onBack = onBack,
    ) {
        Box(Modifier.fillMaxWidth(), Alignment.Center) { Avatar(name, image, 96.dp) }
        TextField("Nombre", name, { name = it }, max = 60)
        UserField(
            username, { username = it }, "Con él entras a Nuvora",
            label = if (named) "Usuario" else "Usuario (opcional)",
        )
        drawingGroups.forEachIndexed { index, (title, drawings) ->
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Quiet(title)
                FlowRow(
                    Modifier.selectableGroup(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    if (index == 0) Face("Inicial del nombre", name, null, Drawing.of(image) == null) { image = null }
                    for (one in drawings) Face(one.label, name, one.saved, one.saved == image) { image = one.saved }
                }
            }
        }
    }
}

@Composable
private fun Face(label: String, name: String, image: String?, selected: Boolean, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Surface(
        shape = CircleShape,
        color = colors.background,
        border = if (selected) BorderStroke(2.dp, colors.onSurface) else null,
        modifier = Modifier.clip(CircleShape).selectable(selected, role = Role.RadioButton, onClick = onClick)
            .semantics { contentDescription = label },
    ) { Box(Modifier.padding(4.dp)) { Avatar(name.ifBlank { "A" }, image, 48.dp) } }
}

@Composable
fun PasswordScreen(form: FormState, account: Write, onBack: () -> Unit) {
    var current by remember { mutableStateOf("") }
    var next by remember { mutableStateOf("") }
    FormPage(
        "Contraseña",
        form,
        problem = when {
            current.isEmpty() -> "Escribe tu contraseña actual."
            current == next -> "Elige una distinta de la actual."
            else -> checkNewPassword(next)
        },
        onSave = { account("Contraseña cambiada", onBack) { changePassword(current, next) } },
        onBack = onBack,
        saveLabel = "Cambiar contraseña",
    ) {
        PasswordField("Contraseña actual", current, { current = it })
        PasswordField("Contraseña nueva", next, { next = it }, hint = "Mínimo 8 caracteres. Se cierra tu sesión en los demás dispositivos", isNew = true)
    }
}

@Composable
fun RecoveryCodeScreen(form: FormState, onCreate: (String) -> Unit, onBack: () -> Unit) {
    var password by remember { mutableStateOf("") }
    FormPage(
        "Código de recuperación",
        form,
        problem = if (password.isEmpty()) "Escribe tu contraseña." else null,
        onSave = { onCreate(password) },
        onBack = onBack,
        saveLabel = "Crear código",
    ) {
        Text("Sirve para elegir otra contraseña si olvidas la tuya. Al crear uno nuevo, el anterior deja de servir.")
        PasswordField("Contraseña", password, { password = it }, hint = "Para confirmar que eres tú")
    }
}

@Composable
fun DeleteAccountScreen(form: FormState, onDelete: (String) -> Unit, onBack: () -> Unit, onOpen: (Screen) -> Unit = {}) {
    var password by remember { mutableStateOf("") }
    var asking by remember { mutableStateOf(false) }
    FormPage(
        "Eliminar cuenta",
        form,
        problem = if (password.isEmpty()) "Escribe tu contraseña." else null,
        onSave = { asking = true },
        onBack = onBack,
        saveLabel = "Eliminar mi cuenta",
    ) {
        Text("Se borran tu usuario y todo lo que registraste: cuentas, movimientos, cajitas, presupuestos y deudas.")
        SecondButton("Descargar mis datos antes") { onOpen(Screen.ExportData) }
        PasswordField("Contraseña", password, { password = it }, hint = "Para confirmar que eres tú")
    }
    if (asking) {
        Confirm(
            "¿Eliminar tu cuenta de Nuvora?", "Se borrará todo lo que has registrado. No podrás recuperarlo después.",
            "Eliminar", { asking = false },
        ) { onDelete(password) }
    }
}

@Composable
fun MonthStartScreen(start: Int, form: FormState, account: Write, onBack: () -> Unit) {
    var day by rememberSaveable { mutableIntStateOf(start) }
    val month = Month.of(LocalDate.now(), day)
    val colors = MaterialTheme.colorScheme
    FormPage(
        "Inicio del mes",
        form,
        problem = null,
        onSave = { account("Tu mes quedó actualizado", onBack) { saveMonthStart(day) } },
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

@Composable
fun DevicesScreen(devices: List<Device>, form: FormState, write: Write, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    val (here, others) = devices.partition(Device::current)
    Page("Dispositivos", onBack) {
        Text("Tu cuenta está abierta aquí. Si no reconoces alguno, ciérralo y cambia tu contraseña.")
        if (form.error != null) ErrorText(form.error)
        Part("Este dispositivo") { CardBox { for (one in here) DeviceRow(one, null) } }
        if (others.isNotEmpty()) {
            Part("Otros dispositivos") {
                CardBox {
                    for (one in others) {
                        DeviceRow(one) { write("Sesión cerrada", {}) { closeDevice(one.id) } }
                    }
                }
                if (others.size > 1) {
                    SecondButton("Cerrar todas las demás", enabled = !form.saving) {
                        write("Las demás sesiones se cerraron", {}) { closeDevice(null) }
                    }
                }
            }
        }
        Quiet("Una sesión cerrada ya no puede cambiar nada, pero puede ver tus datos hasta cinco minutos más.")
        SecondButton("Cambiar contraseña") { onOpen(Screen.Password) }
    }
}

@Composable
private fun DeviceRow(device: Device, onClose: (() -> Unit)?) {
    fun dayOf(time: Long): String {
        val day = "${Instant.ofEpochMilli(time).atZone(ZoneId.systemDefault()).toLocalDate()}"
        // Without the year: a session that is not used ends in a week.
        return formatDayOfMonth(day, day)
    }
    val (first, last) = dayOf(device.since) to dayOf(device.lastUsed)
    Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
        Symbol(if (device.isApp) Icons.Update else Icons.Devices, MaterialTheme.colorScheme.onSurfaceVariant)
        Column(Modifier.weight(1f)) {
            Text(device.name)
            Quiet(if (first == last) "Desde el $first" else "Desde el $first, usado el $last")
        }
        if (onClose != null) TextButton(onClose) { Text("Cerrar") }
    }
}
