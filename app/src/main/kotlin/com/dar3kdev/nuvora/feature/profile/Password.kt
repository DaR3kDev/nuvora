package com.dar3kdev.nuvora.feature.profile

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.design.Confirm
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.feature.shared.PasswordField
import com.dar3kdev.nuvora.feature.shared.checkNewPassword
import com.dar3kdev.nuvora.navigation.Screen

@Composable
fun PasswordScreen(form: FormState, onSave: (current: String, next: String) -> Unit, onBack: () -> Unit) {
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
        onSave = { onSave(current, next) },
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
