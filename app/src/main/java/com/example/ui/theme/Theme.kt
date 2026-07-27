package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val UrbanDarkColorScheme = darkColorScheme(
    primary = UrbanPrimary,
    onPrimary = UrbanOnPrimary,
    primaryContainer = UrbanPrimaryContainer,
    onPrimaryContainer = UrbanOnPrimary,
    background = UrbanBackground,
    onBackground = UrbanOnSurface,
    surface = UrbanSurface,
    onSurface = UrbanOnSurface,
    surfaceVariant = UrbanSurfaceHighest,
    onSurfaceVariant = UrbanOnSurfaceVariant,
    outline = UrbanOutline
)

@Composable
fun UrbanBrewTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = UrbanDarkColorScheme,
        typography = Typography,
        content = content
    )
}

