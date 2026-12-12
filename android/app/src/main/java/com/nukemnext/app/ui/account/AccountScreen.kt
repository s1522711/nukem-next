package com.nukemnext.app.ui.account

import android.os.Build
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Key
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedSecureTextField
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nukemnext.app.BuildConfig
import com.nukemnext.app.data.Achievement
import com.nukemnext.app.ui.appViewModel
import com.nukemnext.app.ui.components.Loadable
import com.nukemnext.app.ui.components.SectionHeader
import com.nukemnext.app.ui.components.formatDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountScreen(onSignIn: () -> Unit) {
    val vm = appViewModel { AccountViewModel(it.api, it.session) }
    val session by vm.session.collectAsStateWithLifecycle()
    val me by vm.me.collectAsStateWithLifecycle()
    val dynamicColor by vm.dynamicColor.collectAsStateWithLifecycle()
    val clearance by vm.clearance.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    var showPasswordDialog by rememberSaveable { mutableStateOf(false) }
    var confirmSignOut by rememberSaveable { mutableStateOf(false) }

    LaunchedEffect(vm) { vm.messages.collect { snackbar.showSnackbar(it) } }
    LaunchedEffect(vm) { vm.passwordChanged.collect { showPasswordDialog = false } }

    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = { LargeTopAppBar(title = { Text("Account") }, scrollBehavior = scrollBehavior) },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(bottom = 24.dp)) {
            val current = session
            if (current == null) {
                ListItem(
                    leadingContent = { Avatar("?") },
                    supportingContent = { Text("Sign in to check out, track orders and file field reports.") },
                ) { Text("Not signed in") }
                Button(onClick = onSignIn, modifier = Modifier.padding(horizontal = 16.dp).fillMaxWidth()) { Text("Sign in or register") }
            } else {
                ListItem(
                    leadingContent = { Avatar(current.user.username.take(1).uppercase()) },
                    supportingContent = { Text(if (current.user.admin) "Clearance: Level 4 Command" else "Clearance: Level 1 Standard") },
                ) { Text(current.user.username, style = MaterialTheme.typography.titleLarge) }

                val achievements = (me as? Loadable.Ready)?.value?.achievements
                SectionHeader(
                    if (achievements != null) "Commendations (${achievements.count { it.unlocked }} / ${achievements.size})" else "Commendations",
                )
                when (val state = me) {
                    Loadable.Loading -> Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                    is Loadable.Failed -> ListItem(
                        supportingContent = { Text(state.message) },
                        trailingContent = { TextButton(onClick = vm::load) { Text("Retry") } },
                    ) { Text("Couldn't load commendations") }
                    is Loadable.Ready -> state.value.achievements.forEach { AchievementRow(it) }
                }

                SectionHeader("Security")
                ListItem(
                    onClick = { showPasswordDialog = true },
                    leadingContent = { Icon(Icons.Outlined.Key, null) },
                    supportingContent = { Text("Signs out your other devices") },
                ) { Text("Change password") }
                ListItem(
                    onClick = { confirmSignOut = true },
                    leadingContent = { Icon(Icons.AutoMirrored.Filled.Logout, null) },
                ) { Text("Sign out") }
            }

            SectionHeader("Settings")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                ListItem(
                    onClick = { vm.setDynamicColor(!dynamicColor) },
                    leadingContent = { Icon(Icons.Outlined.Palette, null) },
                    supportingContent = { Text("Use Material You colors instead of the Nukem palette") },
                    trailingContent = { Switch(checked = dynamicColor, onCheckedChange = vm::setDynamicColor) },
                ) { Text("Wallpaper colors") }
            }
            if (clearance) {
                ListItem(
                    leadingContent = { Icon(Icons.Outlined.Shield, null, tint = MaterialTheme.colorScheme.error) },
                    supportingContent = { Text("Granted. You were never here.") },
                ) { Text("Classified clearance") }
            }
            HorizontalDivider(Modifier.padding(vertical = 8.dp))
            ListItem(
                leadingContent = { Icon(Icons.Outlined.Info, null) },
                supportingContent = { Text(BuildConfig.API_BASE_URL.removePrefix("https://")) },
            ) { Text("Nukem ${BuildConfig.VERSION_NAME}") }
        }
    }

    if (showPasswordDialog) {
        ChangePasswordDialog(
            busy = vm.changingPassword,
            onDismiss = { showPasswordDialog = false },
            onSubmit = vm::changePassword,
        )
    }
    if (confirmSignOut) {
        AlertDialog(
            onDismissRequest = { confirmSignOut = false },
            title = { Text("Sign out?") },
            text = { Text("Your cart stays on this phone.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmSignOut = false
                    vm.signOut()
                }) { Text("Sign out") }
            },
            dismissButton = { TextButton(onClick = { confirmSignOut = false }) { Text("Cancel") } },
        )
    }
}

@Composable
private fun Avatar(initial: String) {
    Surface(shape = CircleShape, color = MaterialTheme.colorScheme.primaryContainer, modifier = Modifier.size(48.dp)) {
        Box(contentAlignment = Alignment.Center) {
            Text(initial, style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.onPrimaryContainer)
        }
    }
}

@Composable
private fun AchievementRow(achievement: Achievement) {
    ListItem(
        modifier = Modifier.alpha(if (achievement.unlocked) 1f else 0.55f),
        leadingContent = {
            Icon(
                if (achievement.unlocked) Icons.Filled.EmojiEvents else Icons.Filled.Lock,
                null,
                tint = if (achievement.unlocked) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurfaceVariant,
            )
        },
        supportingContent = { Text(achievement.description) },
        trailingContent = achievement.unlockedAt?.let { { Text(formatDate(it), style = MaterialTheme.typography.labelSmall) } },
    ) { Text(if (achievement.unlocked) achievement.name else "Locked") }
}

@Composable
private fun ChangePasswordDialog(busy: Boolean, onDismiss: () -> Unit, onSubmit: (String, String, String) -> Unit) {
    val currentState = rememberTextFieldState()
    val newState = rememberTextFieldState()
    val confirmState = rememberTextFieldState()
    val current = currentState.text.toString()
    val new = newState.text.toString()
    val confirm = confirmState.text.toString()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Change password") },
        text = {
            Column {
                PasswordField(currentState, "Current password")
                PasswordField(newState, "New password")
                PasswordField(confirmState, "Confirm new password", isError = confirm.isNotEmpty() && confirm != new)
            }
        },
        confirmButton = {
            TextButton(onClick = { onSubmit(current, new, confirm) }, enabled = !busy && current.isNotEmpty() && new.isNotEmpty() && confirm.isNotEmpty()) {
                Text(if (busy) "Saving…" else "Change")
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}

@Composable
fun PasswordField(state: TextFieldState, label: String, isError: Boolean = false, modifier: Modifier = Modifier) {
    OutlinedSecureTextField(
        state = state,
        label = { Text(label) },
        isError = isError,
        modifier = modifier.fillMaxWidth().padding(bottom = 8.dp),
    )
}

