package com.dar3kdev.nuvora.feature.help

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.Line
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.Total
import com.dar3kdev.nuvora.domain.rules.formatMoney

private class Topic(val icon: Int, val title: String, val detail: String, val example: String)

private val topics = listOf(
    Topic(Icons.Card, "Cuentas", "Los lugares donde está tu dinero", "Billetera, Banco, Alcancía"),
    Topic(Icons.Transactions, "Movimientos", "Cada vez que gastas o recibes dinero", "Gasté $ 8.000 en el bus"),
    Topic(
        Icons.Pocket, "Cajitas", "Dinero guardado para algo, como en un sobre. No sale de tu cuenta",
        "Una cajita para los regalos de Navidad",
    ),
    Topic(
        Icons.Salary, "Reparto del salario", "Divide lo que ganas y mira cómo va cada parte",
        "La mitad para la casa y un poco para ahorrar",
    ),
    Topic(
        Icons.Budget, "Presupuestos", "Lo máximo que quieres gastar en algo al mes. Te avisa, pero no te bloquea",
        "Hasta $ 200.000 en mercado",
    ),
    Topic(Icons.Debt, "Deudas y préstamos", "Lo que debes y lo que te deben, con cada pago", "Le presté $ 50.000 a mi sobrino"),
    Topic(
        Icons.Repeat, "Movimientos que se repiten",
        "Lo que pagas o recibes cada mes. Lo escribes una vez y Nuvora lo anota en su fecha", "El arriendo, el 5 de cada mes",
    ),
)

private val tips = listOf(
    Icons.Edit to "Toca un movimiento para corregirlo o eliminarlo",
    Icons.Show to "El ojo de Inicio oculta los valores si hay gente cerca",
    Icons.Open to "Desliza hacia abajo para actualizar",
)

private val questions = listOf(
    "¿Y si me equivoco?" to "Toca lo que anotaste y corrígelo o elimínalo. Las cuentas se arreglan solas.",
    "¿La cajita saca dinero de mi banco?" to "No. El dinero sigue en tu banco. Nuvora solo recuerda que ya tiene un destino.",
    "¿Qué hago al sacar dinero del cajero?" to
        "Toca +, luego Transferir, y pásalo de tu banco a tu billetera. No es un gasto: sigue siendo tuyo.",
    "¿Tengo que anotar todo?" to "Empieza por lo grande, como mercado, recibos y arriendo. Con eso ya ves en qué se va.",
    "¿Y si no tengo internet?" to "Anota igual. Queda guardado en el teléfono y se envía solo cuando vuelva la conexión.",
    "¿Y si cambio de teléfono?" to "Entra con tu usuario y tu contraseña, y encuentras todo como lo dejaste.",
)

/** Someone's month, the same one in the help and in the welcome. */
object Story {
    const val NAME = "Rosa"
    const val START = 1_000_000L
    const val GROCERIES = 120_000L
    const val SET_ASIDE = 300_000L
    const val GOAL = 500_000L
    const val LIMIT = 200_000L
    const val FREE = START - GROCERIES - SET_ASIDE
}

/** What is left free, as a sum. */
@Composable
fun FreeSum() = CardBox {
    Line("En el banco", formatMoney(Story.START))
    Line("Mercado", formatMoney(-Story.GROCERIES))
    Line("Cajita Viaje", formatMoney(-Story.SET_ASIDE))
    Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) { Total("Libre para gastar", Story.FREE) }
}

@Composable
fun HelpScreen(onBack: () -> Unit, onWelcome: () -> Unit = {}) {
    Page("Cómo funciona", onBack) {
        Part("Un cuaderno para tus cuentas") {
            Text("Anotas lo que tienes, lo que gastas y lo que guardas. Nuvora hace las sumas y te dice cuánto puedes gastar.")
            Text("No se conecta con tu banco, no pide sus claves y no mueve tu dinero.")
        }
        Part("Así la usa ${Story.NAME}") {
            CardBox {
                val steps = listOf(
                    "Tiene ${formatMoney(Story.START)} en el banco. Crea una cuenta llamada Banco y escribe ese valor.",
                    "Hace mercado por ${formatMoney(Story.GROCERIES)}. Toca +, escribe el valor, elige Mercado y guarda.",
                    "Quiere visitar a su hermana. Crea una cajita llamada Viaje y le pone ${formatMoney(Story.SET_ASIDE)}.",
                )
                steps.forEachIndexed { index, step ->
                    Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp), Arrangement.spacedBy(12.dp)) {
                        Quiet("${index + 1}")
                        Text(step)
                    }
                }
            }
            Text("Al abrir Nuvora, el número grande es lo que le queda libre:")
            FreeSum()
        }
        Part("Las partes de Nuvora") {
            CardBox {
                for (one in topics) {
                    Row(
                        Modifier.semantics(mergeDescendants = true) {}.padding(horizontal = 16.dp, vertical = 12.dp),
                        Arrangement.spacedBy(12.dp),
                        Alignment.CenterVertically,
                    ) {
                        Symbol(one.icon, MaterialTheme.colorScheme.onSurfaceVariant)
                        Column {
                            Text(one.title, style = MaterialTheme.typography.labelLarge)
                            Text(one.detail)
                            Quiet("Ejemplo: ${one.example}")
                        }
                    }
                }
            }
        }
        Part("Bueno saberlo") {
            CardBox {
                for ((icon, tip) in tips) {
                    Row(Modifier.padding(horizontal = 16.dp, vertical = 10.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                        Symbol(icon, MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(tip)
                    }
                }
            }
        }
        Part("Preguntas comunes") {
            CardBox {
                for ((question, answer) in questions) {
                    Column(Modifier.padding(horizontal = 16.dp, vertical = 10.dp), Arrangement.spacedBy(4.dp)) {
                        Text(question, style = MaterialTheme.typography.labelLarge)
                        Text(answer, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
        SecondButton("Ver la bienvenida", onClick = onWelcome)
    }
}
