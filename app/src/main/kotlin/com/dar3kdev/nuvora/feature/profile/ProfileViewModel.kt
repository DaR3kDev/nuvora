package com.dar3kdev.nuvora.feature.profile

import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FeatureViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.domain.Device

/** Changes the user. What says who they are is read again, so it takes the link for that. */
class ProfileViewModel(userLink: AppLink) : FeatureViewModel<Unit>(userLink, question = null) {
    fun save(name: String, username: String?, image: String?, onSaved: () -> Unit) =
        change("Perfil actualizado", onSaved) { updateProfile(name, username, image) }

    fun changePassword(current: String, next: String, onSaved: () -> Unit) =
        change("Contraseña cambiada", onSaved) { changePassword(current, next) }

    fun saveMonthStart(day: Int, onSaved: () -> Unit) = change("Tu mes quedó actualizado", onSaved) { saveMonthStart(day) }
}

/** Where the account is open. */
class DevicesViewModel(link: AppLink) : FeatureViewModel<List<Device>>(link, Questions.devices, keep = false) {
    /** Without an `id`, all of them except this one. */
    fun close(id: String?) = change(if (id == null) "Las demás sesiones se cerraron" else "Sesión cerrada", {}) { closeDevice(id) }
}
