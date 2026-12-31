package com.dar3kdev.nuvora.feature.shared

import androidx.compose.runtime.Composable
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.navigation.Screen

/** Nothing can be written down without an account. */
@Composable
fun NoAccounts(detail: String = "Cada movimiento entra o sale de una cuenta.", onOpen: (Screen) -> Unit) =
    Empty("Primero crea una cuenta", detail, "Crear cuenta") { onOpen(Screen.AccountEditor()) }
