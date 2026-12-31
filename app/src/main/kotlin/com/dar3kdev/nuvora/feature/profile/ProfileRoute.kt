package com.dar3kdev.nuvora.feature.profile

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.feature.shared.Loaded
import com.dar3kdev.nuvora.feature.shared.asked
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins each form of the user with its ViewModel, which lasts as long as it is open. */
@Composable
fun ProfileRoute(screen: Screen, key: Int, app: NuvoraViewModel, user: User?, navigator: Navigator) {
    val model = viewModel(rememberViewModelStoreOwner()) { ProfileViewModel(app.userLink) }
    val state by model.state.collectAsStateWithLifecycle()
    val back: () -> Unit = { navigator.close(key) }
    when (screen) {
        Screen.ProfileEditor -> if (user != null) ProfileEditor(
            user, state.form, { name, username, image -> model.save(name, username, image, back) }, back,
        )
        Screen.Password -> PasswordScreen(state.form, { current, next -> model.changePassword(current, next, back) }, back)
        Screen.MonthStart -> MonthStartScreen(user?.monthStart ?: 1, state.form, { model.saveMonthStart(it, back) }, back)
        else -> Unit
    }
}

@Composable
fun DevicesRoute(key: Int, app: NuvoraViewModel, navigator: Navigator) {
    val model = viewModel(rememberViewModelStoreOwner()) { DevicesViewModel(app.link) }
    val state by model.state.collectAsStateWithLifecycle()
    val back: () -> Unit = { navigator.close(key) }
    Loaded(state.asked(model::retry), "Dispositivos", back) { DevicesScreen(it, state.form, model::close, navigator::open, back) }
}
