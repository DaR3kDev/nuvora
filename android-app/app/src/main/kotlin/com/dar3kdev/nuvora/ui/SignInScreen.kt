package com.dar3kdev.nuvora.ui

import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.PIN_LENGTH

/** What the person can do before there is a session. */
class SignInActions(
    val signIn: (user: String, password: String) -> Unit,
    val signUp: (user: String, password: String) -> Unit = { _, _ -> },
    val recover: (user: String, code: String, password: String) -> Unit = { _, _, _ -> },
    /** Another form: what went wrong in this one is not of the next. */
    val changed: () -> Unit = {},
)

enum class SignInView(val title: String, val action: String) {
    Known("Entra a Nuvora", "Entrar"),
    New("Crea tu cuenta", "Crear cuenta"),
    Forgot("Recupera tu acceso", "Cambiar contraseña"),
}

@Composable
fun Logo(size: Dp) = Image(
    painterResource(LocalPreferences.current.logo.image), null,
    Modifier.size(size).clip(RoundedCornerShape(size / 4)),
)

@Composable
fun SignInScreen(busy: Boolean, error: String?, actions: SignInActions, first: SignInView = SignInView.Known) {
    var view by rememberSaveable { mutableStateOf(first) }
    val go = { next: SignInView ->
        actions.changed()
        view = next
    }
    BackHandler(view != SignInView.Known) { go(SignInView.Known) }
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().imePadding().verticalScroll(rememberScrollState()).padding(Margin),
        Arrangement.spacedBy(16.dp),
    ) {
        Column(Modifier.padding(top = 32.dp), Arrangement.spacedBy(16.dp)) {
            Logo(72.dp)
            Text(view.title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
            Quiet("Separa tu dinero y mira cuánto te queda libre")
        }
        key(view) { SignInForm(view, busy, error, actions) }
        if (view == SignInView.Known) {
            SecondButton("Crear una cuenta", Modifier.fillMaxWidth()) { go(SignInView.New) }
            SecondButton("Olvidé mi contraseña", Modifier.fillMaxWidth()) { go(SignInView.Forgot) }
        } else {
            val back = if (view == SignInView.New) "Ya tengo cuenta" else "Volver a entrar"
            SecondButton(back, Modifier.fillMaxWidth()) { go(SignInView.Known) }
        }
    }
}

@Composable
private fun SignInForm(view: SignInView, busy: Boolean, error: String?, actions: SignInActions) {
    var user by rememberSaveable { mutableStateOf("") }
    var code by rememberSaveable { mutableStateOf("") }
    // Not saved with the screen: Android would write it to the phone.
    var password by remember { mutableStateOf("") }
    var tried by remember { mutableStateOf(false) }
    val isNew = view == SignInView.New
    val problem = when {
        user.isBlank() -> "Escribe tu usuario."
        isNew && checkUsername(user) != null -> checkUsername(user)
        view == SignInView.Forgot && !isCode(code) -> "El código tiene 16 letras y números."
        view == SignInView.Known -> if (password.isEmpty()) "Escribe tu contraseña." else null
        else -> checkNewPassword(password)
    }
    val send = {
        tried = true
        if (problem == null && !busy) {
            when (view) {
                SignInView.Known -> actions.signIn(user, password)
                SignInView.New -> actions.signUp(user.trim(), password)
                SignInView.Forgot -> actions.recover(user.trim(), code, password)
            }
        }
    }
    UserField(
        user, { user = it }, if (isNew) "Con él entras a Nuvora. Sin espacios" else null,
        if (isNew) ContentType.NewUsername else ContentType.Username,
    )
    if (view == SignInView.Forgot) {
        TextField(
            "Código de recuperación", code, { code = it }, max = 40, capitals = true,
            hint = "El que guardaste al crear tu cuenta o en Perfil",
        )
    }
    PasswordField(
        if (view == SignInView.Forgot) "Contraseña nueva" else "Contraseña", password, { password = it },
        hint = when (view) {
            SignInView.Known -> null
            SignInView.New -> "Mínimo 8 caracteres. Luego te damos un código por si la olvidas"
            SignInView.Forgot -> "Mínimo 8 caracteres"
        },
        isNew = view != SignInView.Known, onDone = send,
    )
    val shown = if (tried && problem != null) problem else error
    if (shown != null) ErrorText(shown)
    MainButton(if (busy) "Un momento…" else view.action, enabled = !busy, onClick = send)
}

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

private fun isCode(code: String) = code.replace(Regex("[\\s-]"), "").length == 16

@Composable
fun UserField(user: String, onChange: (String) -> Unit, hint: String? = null, type: ContentType = ContentType.Username, label: String = "Usuario") =
    OutlinedTextField(
        value = user,
        onValueChange = onChange,
        label = { Text(label) },
        supportingText = hint?.let { { Text(it) } },
        singleLine = true,
        shape = ControlShape,
        keyboardOptions = KeyboardOptions(
            capitalization = KeyboardCapitalization.None,
            autoCorrectEnabled = false,
            keyboardType = KeyboardType.Email,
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

/** Shown once: afterwards nobody can read it again, only create another. */
@Composable
fun KeepCodeScreen(code: String, onDone: () -> Unit) {
    val context = LocalContext.current
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(Margin),
        Arrangement.spacedBy(20.dp),
    ) {
        PageTitle("Guarda este código")
        Text("Si olvidas tu contraseña, con este código eliges otra. Guárdalo fuera de este teléfono: no lo volveremos a mostrar.")
        CardBox {
            SelectionContainer(Modifier.padding(horizontal = 16.dp, vertical = 20.dp)) {
                // In two lines of the same length, whatever the size of the text.
                Text(code.chunked(10).joinToString("\n") { it.trim('-') }, style = MaterialTheme.typography.headlineMedium)
            }
        }
        SecondButton("Guardar o compartir", Modifier.fillMaxWidth()) {
            val message = Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, "Mi código de recuperación de Nuvora: $code")
            context.startActivity(Intent.createChooser(message, null))
        }
        MainButton("Ya lo guardé", enabled = true, onClick = onDone)
    }
}
