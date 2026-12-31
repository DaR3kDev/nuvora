package com.dar3kdev.nuvora.feature.session

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.Confirm
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.Margin
import com.dar3kdev.nuvora.design.Mood
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.RabbitFace
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.SwitchRow
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.feature.shared.PasswordField
import com.dar3kdev.nuvora.feature.shared.ask
import com.dar3kdev.nuvora.platform.AppLock
import com.dar3kdev.nuvora.platform.BiometricAnswer
import com.dar3kdev.nuvora.platform.BiometricSupport
import com.dar3kdev.nuvora.platform.PIN_LENGTH
import com.dar3kdev.nuvora.platform.askBiometrics
import com.dar3kdev.nuvora.platform.biometricSupport
import com.dar3kdev.nuvora.platform.checkPin
import com.dar3kdev.nuvora.platform.lockDelays
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private fun waitText(ms: Long): String {
    val seconds = (ms + 999) / 1000
    return if (seconds < 60) "$seconds s" else "${(seconds + 59) / 60} min"
}

/** Asks for the fingerprint or face as soon as the app is in front, with the PIN as alternative. */
@Composable
fun LockScreen(lock: AppLock, onSignOut: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val owner = LocalLifecycleOwner.current
    var pin by remember { mutableStateOf("") }
    var checking by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var leaving by remember { mutableStateOf(false) }
    var changed by remember { mutableStateOf(false) }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    val state by lock.state.collectAsState()
    val biometrics = state.settings?.biometrics == true
    val attempts = state.attempts
    val wait = attempts.blockedUntil - now
    LaunchedEffect(attempts) {
        now = System.currentTimeMillis()
        while (now < attempts.blockedUntil) {
            delay(500)
            now = System.currentTimeMillis()
        }
    }
    suspend fun ask() {
        when (askBiometrics(context, "Desbloquea Nuvora")) {
            BiometricAnswer.Accepted -> lock.unlock()
            // It can be of someone else. Whoever knows the PIN decides whether to turn it on again.
            BiometricAnswer.Changed -> {
                changed = true
                lock.update { copy(biometrics = false) }
            }
            BiometricAnswer.Refused -> Unit
        }
    }
    // Once each time the app comes to the front: the prompt itself does not stop it.
    LaunchedEffect(owner, biometrics) {
        if (biometrics) owner.repeatOnLifecycle(Lifecycle.State.STARTED) { ask() }
    }
    fun type(next: String) {
        pin = next
        error = null
        if (next.length < PIN_LENGTH) return
        checking = true
        scope.launch {
            if (lock.accepts(next)) return@launch lock.unlock()
            pin = ""
            checking = false
            error = "Ese no es tu PIN."
        }
    }
    val enabled = !checking && !attempts.exhausted && wait <= 0
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(Margin),
        Arrangement.spacedBy(24.dp, Alignment.CenterVertically),
        Alignment.CenterHorizontally,
    ) {
        // It keeps watch, and worries when the PIN is not the one.
        RabbitFace(if (error != null || wait > 0 || attempts.exhausted) Mood.Waiting else Mood.Hello, 96.dp)
        Box(Modifier.heightIn(min = 24.dp)) {
            when {
                attempts.exhausted -> ErrorText("Demasiados intentos. Tu PIN ya no sirve para entrar.")
                wait > 0 -> ErrorText("Demasiados intentos. Espera ${waitText(wait)}.")
                error != null -> ErrorText(error!!)
                changed -> Quiet("Por seguridad, ahora hace falta tu PIN. Después activa otra vez la huella o el rostro en Perfil.")
                else -> Quiet("Escribe tu PIN de Nuvora")
            }
        }
        val colors = MaterialTheme.colorScheme
        Row(
            Modifier.semantics(mergeDescendants = true) { contentDescription = "${pin.length} de $PIN_LENGTH números" },
            Arrangement.spacedBy(14.dp),
        ) {
            repeat(PIN_LENGTH) {
                Box(Modifier.size(14.dp).clip(CircleShape).background(if (it < pin.length) colors.primary else colors.outline))
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            for (row in listOf("123", "456", "789")) {
                Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                    for (digit in row) Digit(digit, enabled) { type(pin + digit) }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                Box(Modifier.size(72.dp), Alignment.Center) {
                    if (biometrics) SymbolButton(Icons.Fingerprint, "Usar huella o rostro") { scope.launch { ask() } }
                }
                Digit('0', enabled) { type(pin + '0') }
                Box(Modifier.size(72.dp), Alignment.Center) {
                    SymbolButton(Icons.Erase, "Borrar", pin.isNotEmpty() && enabled) { pin = pin.dropLast(1) }
                }
            }
        }
        SecondButton("Olvidé mi PIN") { leaving = true }
    }
    if (leaving) {
        Confirm(
            "¿Entrar con tu contraseña?",
            "Se cierra la sesión y se quita el PIN de este teléfono. Después entras con tu usuario y tu contraseña.",
            "Cerrar sesión", { leaving = false }, onSignOut,
        )
    }
}

@Composable
private fun Digit(digit: Char, enabled: Boolean, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Surface(onClick, Modifier.size(72.dp), enabled, CircleShape, color = colors.surface) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                "$digit", color = if (enabled) colors.onSurface else colors.onSurfaceVariant,
                style = MaterialTheme.typography.headlineMedium,
            )
        }
    }
}

private enum class Editing { Pin, TurnOff }

@Composable
fun SecurityScreen(lock: AppLock, userId: String, onSaid: (String) -> Unit, onBack: () -> Unit) {
    val state by lock.state.collectAsState()
    val settings = state.settings?.takeIf { state.appliesTo(userId) }
    var editing by remember { mutableStateOf<Editing?>(null) }
    Page("Bloqueo de la app", onBack) {
        if (settings == null) {
            Quiet(
                "Pide un PIN propio al abrir Nuvora, aunque el teléfono ya esté desbloqueado. " +
                    "Después podrás usar también tu huella o rostro.",
            )
            PinForm(lock, hasPin = false, "Activar bloqueo") {
                lock.setPin(userId, it)
                onSaid("Bloqueo activado")
            }
            return@Page
        }
        when (editing) {
            Editing.Pin -> PinForm(lock, hasPin = true, "Cambiar PIN") {
                lock.setPin(userId, it)
                editing = null
                onSaid("PIN cambiado")
            }
            Editing.TurnOff -> PinForm(lock, hasPin = true, "Quitar bloqueo", asksNew = false) {
                lock.remove()
                editing = null
                onSaid("Bloqueo quitado")
            }
            null -> {
                BiometricsSwitch(lock, settings.biometrics, onSaid)
                Choices("Bloquear después de salir", "Al cerrar la app por completo siempre se bloquea.") {
                    for (one in lockDelays) {
                        Choice(if (one == 0) "Al salir" else "$one min", one == settings.delay) { lock.update { copy(delay = one) } }
                    }
                }
                SecondButton("Cambiar PIN") { editing = Editing.Pin }
                SecondButton("Quitar bloqueo") { editing = Editing.TurnOff }
            }
        }
        if (editing != null) SecondButton("Cancelar") { editing = null }
    }
}

@Composable
private fun BiometricsSwitch(lock: AppLock, on: Boolean, onSaid: (String) -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val owner = LocalLifecycleOwner.current
    var support by remember { mutableStateOf(biometricSupport(context)) }
    // They may come back from registering a fingerprint in the settings of the phone.
    LaunchedEffect(owner) {
        owner.repeatOnLifecycle(Lifecycle.State.RESUMED) { support = biometricSupport(context) }
    }
    CardBox {
        SwitchRow("Huella o rostro", on, support.hint, enabled = on || support == BiometricSupport.Ready) { next ->
            if (!next) lock.update { copy(biometrics = false) }
            else scope.launch {
                val answer = askBiometrics(context, "Confirma tu huella o rostro", isNew = true)
                if (answer == BiometricAnswer.Accepted) lock.update { copy(biometrics = true) }
                else onSaid("No se pudo confirmar. Inténtalo de nuevo.")
            }
        }
    }
}

/** Changing a PIN, or taking it away, asks for the current one. */
@Composable
private fun PinForm(lock: AppLock, hasPin: Boolean, action: String, asksNew: Boolean = true, onReady: suspend (String) -> Unit) {
    val scope = rememberCoroutineScope()
    var current by remember { mutableStateOf("") }
    var pin by remember { mutableStateOf("") }
    var repeated by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    if (hasPin) PasswordField("PIN actual", current, { current = it }, pin = true)
    if (asksNew) {
        PasswordField(
            if (hasPin) "PIN nuevo" else "PIN", pin, { pin = it }, pin = true,
            hint = "$PIN_LENGTH números, distintos del PIN de tu teléfono",
        )
        PasswordField("Repite el PIN", repeated, { repeated = it }, pin = true)
    }
    if (error != null) ErrorText(error!!)
    MainButton(action, enabled = !busy) {
        error = when {
            hasPin && current.isEmpty() -> "Escribe tu PIN actual."
            !asksNew -> null
            else -> checkPin(pin) ?: if (pin != repeated) "Los dos PIN no coinciden." else null
        }
        if (error == null) {
            busy = true
            scope.launch {
                if (hasPin && !lock.accepts(current)) {
                    val wait = lock.state.value.attempts.blockedUntil - System.currentTimeMillis()
                    error = if (wait > 0) "Demasiados intentos. Espera ${waitText(wait)}." else "Ese no es tu PIN actual."
                } else onReady(pin)
                busy = false
            }
        }
    }
}
