package com.dar3kdev.nuvora.feature.profile

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.Avatar
import com.dar3kdev.nuvora.design.Drawing
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.drawingGroups
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.feature.shared.UserField
import com.dar3kdev.nuvora.feature.shared.checkUsername

@Composable
fun ProfileEditor(
    user: User,
    form: FormState,
    /** The user name only when it changes. */
    onSave: (name: String, username: String?, image: String?) -> Unit,
    onBack: () -> Unit,
) {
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
            onSave(name.trim(), changed, image)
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
