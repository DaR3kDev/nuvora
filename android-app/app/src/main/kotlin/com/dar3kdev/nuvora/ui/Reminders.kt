package com.dar3kdev.nuvora.ui

import android.Manifest
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.dar3kdev.nuvora.CAN_UPDATE
import com.dar3kdev.nuvora.Place
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.notices.Face
import com.dar3kdev.nuvora.notices.Notice
import com.dar3kdev.nuvora.notices.Notifier
import com.dar3kdev.nuvora.notices.ReminderSettings
import com.dar3kdev.nuvora.notices.dailyHours

/** Asks the phone for permission, if it is missing, and says whether there is. */
@Composable
fun rememberNoticePermission(isAllowed: () -> Boolean): ((Boolean) -> Unit) -> Unit {
    var waiting by remember { mutableStateOf<((Boolean) -> Unit)?>(null) }
    val asking = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        waiting?.invoke(isAllowed())
        waiting = null
    }
    return { answer ->
        // Before Android 13 there is nothing to ask: they are allowed until the person turns them off.
        if (isAllowed() || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) answer(isAllowed())
        else {
            waiting = answer
            asking.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
}

private fun hourText(hour: Int) = when {
    hour == 12 -> "12 m."
    hour < 12 -> "$hour a. m."
    else -> "${hour - 12} p. m."
}

@Composable
fun RemindersScreen(
    settings: ReminderSettings,
    announces: Boolean,
    askPermission: ((Boolean) -> Unit) -> Unit,
    onChange: (ReminderSettings) -> Unit,
    onAnnounce: (Boolean) -> Unit,
    onTest: () -> Unit,
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    var denied by remember { mutableStateOf(false) }

    /** Nothing can be turned on without permission, and anything can be turned off. */
    fun flip(on: Boolean, apply: () -> Unit) {
        if (!on) return apply()
        askPermission { allowed ->
            denied = !allowed
            if (allowed) apply()
        }
    }
    Page("Recordatorios", onBack) {
        CardBox {
            SwitchRow("Anotar los gastos del día", settings.daily != null, "Si ya anotaste algo, ese día no insiste.") { on ->
                flip(on) { onChange(if (on) settings.copy(daily = settings.usual().daily, times = 2) else settings.copy(daily = null)) }
            }
        }
        if (settings.daily != null) {
            Choices("Hora del aviso") {
                for (hour in dailyHours) Choice(hourText(hour), hour == settings.daily) { onChange(settings.copy(daily = hour)) }
            }
            Choices("Cuántas veces al día") {
                listOf("Una", "Dos", "Tres").forEachIndexed { index, label ->
                    Choice(label, index + 1 == settings.times) { onChange(settings.copy(times = index + 1)) }
                }
            }
        }
        CardBox {
            SwitchRow("Pagos próximos", settings.payments, "Repeticiones, deudas y tarjetas. El día antes, a las 9 a. m.") { on ->
                flip(on) { onChange(settings.copy(payments = on)) }
            }
            SwitchRow("Presupuestos", settings.budgets, "Cuando una categoría va por el 80 % de su tope o lo pasa.") { on ->
                flip(on) { onChange(settings.copy(budgets = on)) }
            }
            SwitchRow("Resumen del mes", settings.monthEnd, "Cómo te fue, al día siguiente de cerrarlo.") { on ->
                flip(on) { onChange(settings.copy(monthEnd = on)) }
            }
            if (CAN_UPDATE) {
                SwitchRow("Versiones nuevas", announces, "Una vez al día, hasta que actualices. También con Nuvora cerrada.") { on ->
                    flip(on) { onAnnounce(on) }
                }
            }
        }
        if (denied) {
            ErrorText("Tu teléfono no permite los avisos de Nuvora. Actívalos en sus ajustes y vuelve a intentarlo.")
            SecondButton("Abrir ajustes") {
                context.startActivity(
                    Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName),
                )
            }
        }
        SecondButton("Probar aviso") { flip(true, onTest) }
        Quiet("Los avisos nunca muestran valores.")
    }
}

fun Notifier.test() = show(
    Notice("Así te llegarán los avisos", "Si ves este mensaje, todo está listo.", Face.Party, Place(screen = Screen.Reminders)),
)

/** Asks once, on the first screen, whether to remember things. Before the phone does. */
@Composable
fun ReminderOffer(onAnswer: (Boolean) -> Unit) = RabbitCard(
    R.drawable.rabbit_hello, "¿Te ayudo a no olvidar nada?",
    "Te aviso para anotar tus gastos, de tus pagos y de cómo cerró el mes",
) { TwoAnswers("Ahora no", { onAnswer(false) }, "Sí, avísame") { onAnswer(true) } }
