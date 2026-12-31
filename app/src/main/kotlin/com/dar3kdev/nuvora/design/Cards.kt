package com.dar3kdev.nuvora.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp

/** Its name and, at its side, where to see all of it. */
@Composable
fun Part(title: String, action: String? = null, onAction: () -> Unit = {}, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.heightIn(min = 32.dp), verticalAlignment = Alignment.CenterVertically) {
            Title(title, Modifier.weight(1f))
            if (action != null) {
                TextButton(onAction) { Text(action, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            }
        }
        content()
    }
}

/** Something that the rabbit says, and what can be answered. */
@Composable
fun RabbitCard(mood: Mood, title: String, detail: String, actions: @Composable () -> Unit = {}) {
    CardBox {
        Column(Modifier.padding(horizontal = 16.dp, vertical = 12.dp), Arrangement.spacedBy(16.dp)) {
            Row(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                RabbitFace(mood)
                Column(Modifier.weight(1f)) {
                    Text(title, style = MaterialTheme.typography.labelLarge)
                    Quiet(detail)
                }
            }
            actions()
        }
    }
}

@Composable
fun TwoAnswers(no: String, onNo: () -> Unit, yes: String, onYes: () -> Unit) =
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        SecondButton(no, Modifier.weight(1f), onClick = onNo)
        MainButton(yes, enabled = true, Modifier.weight(1f), onClick = onYes)
    }

/** The name of a section and, at its side, what can be done in it. */
@Composable
fun SectionHeader(title: String, action: @Composable () -> Unit = {}) {
    Row(Modifier.fillMaxWidth().heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
        PageTitle(title, Modifier.weight(1f))
        action()
    }
}

/** The stops of a trail, up to its flag. The text next to it says how many are done. */
@Composable
fun Stops(done: Int, of: Int) {
    val colors = MaterialTheme.colorScheme
    Canvas(Modifier.fillMaxWidth().height(30.dp).clearAndSetSemantics {}) {
        val y = size.height - 8.dp.toPx()
        val radius = 6.dp.toPx()
        val step = (size.width - 34.dp.toPx()) / (of - 1)
        fun stop(index: Int) = Offset(radius + index * step, y)
        drawLine(colors.surfaceVariant, stop(0), stop(of - 1), 5.dp.toPx())
        if (done > 1) drawLine(colors.primary, stop(0), stop(done - 1), 5.dp.toPx())
        for (index in 0 until of) drawCircle(if (index < done) colors.primary else colors.outline, radius, stop(index))
        at(stop(of - 1).x, y - radius, density * 0.26f) { flag(0.6f, colors.onSurfaceVariant) }
    }
}
