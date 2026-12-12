package com.nukemnext.app.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

// The website's palette: cyan glow and crimson on obsidian.
private val Cyan = Color(0xFF4DD8E6)
private val CyanDeep = Color(0xFF006874)
private val Crimson = Color(0xFFFF4D5E)
private val CrimsonDeep = Color(0xFFB3261E)
private val Amber = Color(0xFFFFD23F)

private val NukemDark = darkColorScheme(
    primary = Cyan,
    onPrimary = Color(0xFF00363D),
    primaryContainer = Color(0xFF004F58),
    onPrimaryContainer = Color(0xFF97F0FF),
    secondary = Color(0xFFB1CBD0),
    onSecondary = Color(0xFF1C3438),
    secondaryContainer = Color(0xFF334B4F),
    onSecondaryContainer = Color(0xFFCDE7EC),
    tertiary = Amber,
    onTertiary = Color(0xFF3D2F00),
    tertiaryContainer = Color(0xFF584400),
    onTertiaryContainer = Color(0xFFFFE08A),
    error = Crimson,
    background = Color(0xFF0B1117),
    onBackground = Color(0xFFDEE3E5),
    surface = Color(0xFF0B1117),
    onSurface = Color(0xFFDEE3E5),
    surfaceVariant = Color(0xFF1F2A30),
    onSurfaceVariant = Color(0xFFBFC8CA),
    surfaceContainerLowest = Color(0xFF060A0E),
    surfaceContainerLow = Color(0xFF111A20),
    surfaceContainer = Color(0xFF151F26),
    surfaceContainerHigh = Color(0xFF1B262D),
    surfaceContainerHighest = Color(0xFF223038),
    outline = Color(0xFF3E4F57),
    outlineVariant = Color(0xFF2A3840),
)

private val NukemLight = lightColorScheme(
    primary = CyanDeep,
    onPrimary = Color.White,
    primaryContainer = Color(0xFF97F0FF),
    onPrimaryContainer = Color(0xFF001F24),
    secondary = Color(0xFF4A6267),
    secondaryContainer = Color(0xFFCDE7EC),
    tertiary = Color(0xFF735C00),
    tertiaryContainer = Color(0xFFFFE08A),
    error = CrimsonDeep,
    background = Color(0xFFF5FAFB),
    surface = Color(0xFFF5FAFB),
)

/** Extra colors Material doesn't name: the "danger" accent used for high-yield and classified items. */
object NukemColors {
    val danger @Composable get() = MaterialTheme.colorScheme.error
}

@Composable
fun NukemTheme(
    dynamicColor: Boolean = false,
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    val context = LocalContext.current
    val colors = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        darkTheme -> NukemDark
        else -> NukemLight
    }
    MaterialTheme(colorScheme = colors, typography = Typography(), content = content)
}
