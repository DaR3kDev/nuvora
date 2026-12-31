package com.dar3kdev.nuvora.feature.shared

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import com.dar3kdev.nuvora.design.ControlShape
import com.dar3kdev.nuvora.platform.PIN_LENGTH

fun checkUsername(name: String): String? {
    val text = name.trim()
    return when {
        text.length < 3 -> "El usuario necesita mínimo 3 caracteres."
        text.length > 30 -> "El usuario admite máximo 30 caracteres."
        !Regex("[\\p{L}\\p{M}0-9._-]+").matches(text) -> "Usa letras, números, puntos o guiones, sin espacios."
        else -> null
    }
}

/** The server also refuses the most common ones. */
fun checkNewPassword(password: String): String? = when {
    password.length < 8 -> "La contraseña necesita mínimo 8 caracteres."
    password.length > 128 -> "La contraseña admite máximo 128 caracteres."
    else -> null
}

@Composable
fun UserField(user: String, onChange: (String) -> Unit, hint: String? = null, type: ContentType = ContentType.Username, label: String = "Usuario") =
    OutlinedTextField(
        value = user,
        onValueChange = onChange,
        label = { Text(label) },
        placeholder = { Text("Ej. ana.perez") },
        supportingText = hint?.let { { Text(it) } },
        singleLine = true,
        shape = ControlShape,
        keyboardOptions = KeyboardOptions(
            capitalization = KeyboardCapitalization.None,
            autoCorrectEnabled = false,
            keyboardType = KeyboardType.Ascii,
            imeAction = ImeAction.Next,
        ),
        modifier = Modifier.fillMaxWidth().semantics { contentType = type },
    )

/** Whoever uses it does not keep it with the screen: Android would write it to the phone. */
@Composable
fun PasswordField(
    label: String,
    value: String,
    onChange: (String) -> Unit,
    hint: String? = null,
    isNew: Boolean = false,
    pin: Boolean = false,
    onDone: (() -> Unit)? = null,
) {
    var visible by remember { mutableStateOf(false) }
    OutlinedTextField(
        value = value,
        onValueChange = { onChange(if (pin) it.filter(Char::isDigit).take(PIN_LENGTH) else it.take(200)) },
        label = { Text(label) },
        supportingText = hint?.let { { Text(it) } },
        singleLine = true,
        shape = ControlShape,
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        trailingIcon = { TextButton(onClick = { visible = !visible }) { Text(if (visible) "Ocultar" else "Ver") } },
        keyboardOptions = KeyboardOptions(
            keyboardType = if (pin) KeyboardType.NumberPassword else KeyboardType.Password,
            imeAction = if (onDone == null) ImeAction.Next else ImeAction.Go,
        ),
        keyboardActions = KeyboardActions(onGo = { onDone?.invoke() }),
        modifier = Modifier.fillMaxWidth().then(
            if (pin) Modifier
            else Modifier.semantics { contentType = if (isNew) ContentType.NewPassword else ContentType.Password },
        ),
    )
}
