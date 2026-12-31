package com.dar3kdev.nuvora.feature.shared

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp

@Composable
fun Logo(size: Dp) = Image(
    painterResource(LocalPreferences.current.logo.image), null,
    Modifier.size(size).clip(RoundedCornerShape(size / 4)),
)
