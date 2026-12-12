package com.nukemnext.app.ui.account

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import com.nukemnext.app.ui.appViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SignInScreen(onBack: () -> Unit, onSignedIn: () -> Unit) {
    val vm = appViewModel { SignInViewModel(it.api, it.session) }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var username by rememberSaveable { mutableStateOf("") }
    val passwordState = rememberTextFieldState()
    val confirmState = rememberTextFieldState()
    val password = passwordState.text.toString()
    val confirm = confirmState.text.toString()
    val register = tab == 1

    LaunchedEffect(vm) { vm.done.collect { onSignedIn() } }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (register) "Create account" else "Sign in") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } },
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState())) {
            PrimaryTabRow(selectedTabIndex = tab) {
                Tab(selected = tab == 0, onClick = { tab = 0 }, text = { Text("Sign in") })
                Tab(selected = tab == 1, onClick = { tab = 1 }, text = { Text("Register") })
            }
            Column(Modifier.padding(24.dp)) {
                Text(
                    if (register) "Enlist with the Global Armaments & Tactical Ordnance Logistics Network."
                    else "Welcome back, operative.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(16.dp))
                OutlinedTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = { Text("Username") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next, autoCorrectEnabled = false),
                    modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp)
                        .semantics { contentType = if (register) ContentType.NewUsername else ContentType.Username },
                )
                PasswordField(
                    passwordState, "Password",
                    modifier = Modifier.semantics { contentType = if (register) ContentType.NewPassword else ContentType.Password },
                )
                if (register) {
                    PasswordField(confirmState, "Confirm password", isError = confirm.isNotEmpty() && confirm != password)
                }
                vm.error?.let {
                    Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium)
                }
                Button(
                    onClick = { vm.submit(register, username, password, confirm) },
                    enabled = !vm.busy && username.isNotBlank() && password.isNotEmpty() && (!register || confirm.isNotEmpty()),
                    modifier = Modifier.fillMaxWidth().padding(top = 16.dp),
                ) {
                    if (vm.busy) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                    else Text(if (register) "Create account" else "Sign in")
                }
            }
        }
    }
}
