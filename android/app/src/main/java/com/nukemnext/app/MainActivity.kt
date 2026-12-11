package com.nukemnext.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nukemnext.app.ui.NukemApp
import com.nukemnext.app.ui.theme.NukemTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = application as NukemApplication
        setContent {
            val dynamicColor by app.session.dynamicColor.collectAsStateWithLifecycle()
            NukemTheme(dynamicColor = dynamicColor) {
                NukemApp()
            }
        }
    }
}
