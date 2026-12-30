package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.BuildConfig
import com.dar3kdev.nuvora.CAN_UPDATE
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.UpdateState
import com.dar3kdev.nuvora.core.formatSize

class UpdateActions(val check: () -> Unit, val install: () -> Unit, val cancel: () -> Unit)

@Composable
fun UpdateScreen(state: UpdateState, actions: UpdateActions, onBack: () -> Unit, canUpdate: Boolean = CAN_UPDATE) {
    val release = state.release
    Page("Actualizar Nuvora", onBack) {
        if (!canUpdate) {
            Empty(
                "Esta es una versión de prueba",
                "Tienes la ${BuildConfig.VERSION_NAME}. No se actualiza sola: instala el archivo nuevo cuando lo recibas.",
            )
            return@Page
        }
        if (release == null) {
            if (state.error != null) ErrorText(state.error)
            else if (state.checking || state.checkedAt != null) {
                Empty(
                    if (state.checking) "Buscando una versión nueva…" else "Tienes la última versión", "Nuvora ${BuildConfig.VERSION_NAME}",
                )
            }
            SecondButton(if (state.checking) "Un momento…" else "Buscar de nuevo", enabled = !state.checking, onClick = actions.check)
            return@Page
        }
        Column {
            Text("Nuvora ${release.version}", style = MaterialTheme.typography.headlineMedium)
            Quiet("Tienes la ${BuildConfig.VERSION_NAME}")
        }
        if (state.percent != null) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Descargando, ${state.percent} %")
                Bar(state.percent / 100f, MaterialTheme.colorScheme.primary)
                Quiet("No cierres Nuvora hasta que termine")
            }
            SecondButton("Cancelar", onClick = actions.cancel)
        } else {
            if (state.error != null) ErrorText(state.error)
            MainButton("Actualizar", enabled = true, onClick = actions.install)
            Quiet("Son ${formatSize(release.size)}: es mejor con wifi. Tus datos y tu sesión se quedan como están.")
        }
        Quiet(
            "La primera vez, Android te pide permitir que Nuvora instale apps. Actívalo, vuelve y toca Actualizar otra vez: " +
                "no se descarga de nuevo.",
        )
        if (release.notes.isNotEmpty()) {
            Part("Qué trae") { Column(verticalArrangement = Arrangement.spacedBy(12.dp)) { for (note in release.notes) Text(note) } }
        }
    }
}

/** Says on the first screen that there is a new version. */
@Composable
fun UpdateNotice(version: String, onLater: () -> Unit, onOpen: (Screen) -> Unit) = RabbitCard(
    R.drawable.rabbit_party, "Hay una versión nueva de Nuvora", "Mira qué trae la $version e instálala desde aquí",
) { TwoAnswers("Ahora no", onLater, "Ver") { onOpen(Screen.Update) } }
