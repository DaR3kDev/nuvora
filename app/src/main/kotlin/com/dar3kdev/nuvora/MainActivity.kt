package com.dar3kdev.nuvora

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.dar3kdev.nuvora.feature.App
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import com.dar3kdev.nuvora.navigation.place
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    /** Made here: Android would make it with the first application it saw, which in the tests is another one. */
    private val model by viewModels<NuvoraViewModel> { viewModelFactory { initializer { NuvoraViewModel(application) } } }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // Turning the phone does not arrive again.
        if (savedInstanceState == null) model.arriving = intent.place()
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) { model.followConnection() }
        }
        setContent {
            // Also while the app is not on screen: coming back, what the PIN protects is not seen first.
            val lock by model.lock.state.collectAsState()
            val preferences by model.preferences.now.collectAsState()
            val locks = lock.settings != null
            LaunchedEffect(locks) { hideInRecents(locks) }
            NuvoraTheme(preferences) {
                val state by model.state.collectAsStateWithLifecycle()
                App(state, lock, model)
            }
        }
    }

    /** The list of open apps would show the money that the PIN protects. */
    private fun hideInRecents(hide: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) setRecentsScreenshotEnabled(!hide)
        else if (hide) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.place()?.let { model.arriving = it }
    }

    override fun onStop() {
        super.onStop()
        // Turning the phone is not leaving.
        if (!isChangingConfigurations) model.lock.leave()
    }

    override fun onStart() {
        super.onStart()
        model.lock.comeBack()
        model.refresh()
        model.phone.updater.check()
    }
}
