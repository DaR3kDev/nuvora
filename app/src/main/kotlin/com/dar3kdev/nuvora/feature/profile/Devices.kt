package com.dar3kdev.nuvora.feature.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.domain.Device
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.navigation.Screen
import java.time.Instant
import java.time.ZoneId

@Composable
fun DevicesScreen(
    devices: List<Device>,
    form: FormState,
    /** Without an `id`, all the others. */
    onClose: (id: String?) -> Unit,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
) {
    val (here, others) = devices.partition(Device::current)
    Page("Dispositivos", onBack) {
        Text("Tu cuenta está abierta aquí. Si no reconoces alguno, ciérralo y cambia tu contraseña.")
        if (form.error != null) ErrorText(form.error)
        Part("Este dispositivo") { CardBox { for (one in here) DeviceRow(one, null) } }
        if (others.isNotEmpty()) {
            Part("Otros dispositivos") {
                CardBox {
                    for (one in others) {
                        DeviceRow(one) { onClose(one.id) }
                    }
                }
                if (others.size > 1) {
                    SecondButton("Cerrar todas las demás", enabled = !form.saving) { onClose(null) }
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
