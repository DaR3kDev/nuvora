package com.dar3kdev.nuvora.feature.session

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.os.PersistableBundle
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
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
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.LAND
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.Margin
import com.dar3kdev.nuvora.design.OverSky
import com.dar3kdev.nuvora.design.PageTitle
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.StatusBarInk
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.Walker
import com.dar3kdev.nuvora.design.World
import com.dar3kdev.nuvora.design.spotOf
import com.dar3kdev.nuvora.feature.shared.PasswordField
import com.dar3kdev.nuvora.feature.shared.UserField
import com.dar3kdev.nuvora.feature.shared.checkNewPassword
import com.dar3kdev.nuvora.feature.shared.checkUsername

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
fun SignInScreen(busy: Boolean, error: String?, actions: SignInActions, first: SignInView = SignInView.Known, onBack: (() -> Unit)? = null) {
    var view by rememberSaveable { mutableStateOf(first) }
    val go = { next: SignInView ->
        actions.changed()
        view = next
    }
    BackHandler(view != SignInView.Known || onBack != null) { if (view != SignInView.Known) go(SignInView.Known) else onBack?.invoke() }
    StatusBarInk(overSky = true)
    Column(Modifier.fillMaxSize().navigationBarsPadding().imePadding().verticalScroll(rememberScrollState())) {
        Entrance(view.title)
        Column(
            Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal)).padding(horizontal = Margin, vertical = 8.dp),
            Arrangement.spacedBy(16.dp),
        ) {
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
}

/** The beginning of the trail, where the rabbit waits. */
@Composable
private fun Entrance(title: String) = Box(Modifier.fillMaxWidth()) {
    val width = LocalWindowInfo.current.containerDpSize.width.value
    val rabbit = remember(width) { Walker(spotOf(0, width)) }
    World(rabbit, Modifier.matchParentSize().pointerInput(rabbit) { detectTapGestures { rabbit.touch(it.x.toDp().value) } })
    OverSky {
        Column(Modifier.statusBarsPadding().padding(horizontal = Margin).padding(top = 32.dp, bottom = LAND), Arrangement.spacedBy(4.dp)) {
            Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
            Quiet("Separa tu dinero y mira cuánto te queda libre")
        }
    }
}

@Composable
private fun SignInForm(view: SignInView, busy: Boolean, error: String?, actions: SignInActions) {
    var user by rememberSaveable { mutableStateOf("") }
    // These two are not saved with the screen: Android would keep them out of it.
    var code by remember { mutableStateOf("") }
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

private fun isCode(code: String) = code.replace(Regex("[\\s-]"), "").length == 16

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
        var copied by remember { mutableStateOf<String?>(null) }
        SecondButton("Copiar código", Modifier.fillMaxWidth()) {
            copied = try {
                val clip = ClipData.newPlainText("Código de recuperación", code)
                // The phone does not show it while it is copied.
                clip.description.extras = PersistableBundle().apply { putBoolean("android.content.extra.IS_SENSITIVE", true) }
                context.getSystemService(ClipboardManager::class.java).setPrimaryClip(clip)
                "Código copiado"
            } catch (_: RuntimeException) {
                "No se pudo. Anótalo a mano."
            }
        }
        copied?.let { Quiet(it, Modifier.semantics { liveRegion = LiveRegionMode.Polite }) }
        SecondButton("Guardar o compartir", Modifier.fillMaxWidth()) {
            val message = Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, "Mi código de recuperación de Nuvora: $code")
            context.startActivity(Intent.createChooser(message, null))
        }
        MainButton("Ya lo guardé", enabled = true, onClick = onDone)
    }
}
