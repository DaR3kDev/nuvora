package com.dar3kdev.nuvora

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.dar3kdev.nuvora.ui.App
import com.dar3kdev.nuvora.ui.NuvoraTheme

class MainActivity : ComponentActivity() {
    private val model: NuvoraViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            NuvoraTheme {
                val state by model.state.collectAsStateWithLifecycle()
                App(state, model)
            }
        }
    }

    override fun onStart() {
        super.onStart()
        model.refresh()
    }
}
