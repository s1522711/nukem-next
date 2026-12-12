package com.nukemnext.app.ui

import androidx.compose.runtime.Composable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.nukemnext.app.NukemApplication

/** Creates a screen's ViewModel with access to the app-wide objects. */
@Composable
inline fun <reified VM : ViewModel> appViewModel(
    key: String? = null,
    crossinline create: (NukemApplication) -> VM,
): VM = viewModel(
    key = key,
    factory = viewModelFactory {
        initializer { create(this[APPLICATION_KEY] as NukemApplication) }
    },
)
