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
import androidx.compose.runtime.getValue
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.dar3kdev.nuvora.ui.App
import com.dar3kdev.nuvora.ui.NuvoraTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private val model: NuvoraViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // Turning the phone does not arrive again.
        if (savedInstanceState == null) model.arriving = intent.place()
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) { model.followConnection() }
        }
        setContent {
            val locks = model.lock.settings != null
            LaunchedEffect(locks) { hideInRecents(locks) }
            NuvoraTheme(model.preferences.now) {
                val state by model.state.collectAsStateWithLifecycle()
                App(state, model)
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
