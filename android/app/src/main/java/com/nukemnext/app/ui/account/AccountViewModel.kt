package com.nukemnext.app.ui.account

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nukemnext.app.data.MeResponse
import com.nukemnext.app.data.NukemApi
import com.nukemnext.app.data.SessionStore
import com.nukemnext.app.data.userMessage
import com.nukemnext.app.ui.components.Loadable
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChangedBy
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch

class AccountViewModel(private val api: NukemApi, private val store: SessionStore) : ViewModel() {
    val session = store.session
    val dynamicColor = store.dynamicColor
    val clearance = store.clearance

    private val _me = MutableStateFlow<Loadable<MeResponse>>(Loadable.Loading)
    val me: StateFlow<Loadable<MeResponse>> = _me.asStateFlow()

    var changingPassword by mutableStateOf(false)
        private set

    private val _messages = Channel<String>(Channel.BUFFERED)
    val messages = _messages.receiveAsFlow()

    private val _passwordChanged = Channel<Unit>(Channel.BUFFERED)
    val passwordChanged = _passwordChanged.receiveAsFlow()

    init {
        viewModelScope.launch {
            store.session.distinctUntilChangedBy { it?.user?.id }.collect { if (it != null) load() }
        }
    }

    fun load() {
        viewModelScope.launch {
            if (_me.value !is Loadable.Ready) _me.value = Loadable.Loading
            runCatching { api.me() }
                .onSuccess { _me.value = Loadable.Ready(it) }
                .onFailure { _me.value = Loadable.Failed(it.userMessage()) }
        }
    }

    fun setDynamicColor(enabled: Boolean) {
        viewModelScope.launch { store.setDynamicColor(enabled) }
    }

    fun signOut() {
        viewModelScope.launch {
            store.signOut()
            _me.value = Loadable.Loading
        }
    }

    fun changePassword(current: String, new: String, confirm: String) {
        viewModelScope.launch {
            changingPassword = true
            runCatching { api.changePassword(current, new, confirm) }
                .onSuccess {
                    store.replaceToken(it.token)
                    _passwordChanged.send(Unit)
                    _messages.send("Password updated. Other devices have been signed out.")
                }
                .onFailure { _messages.send(it.userMessage()) }
            changingPassword = false
        }
    }
}

class SignInViewModel(private val api: NukemApi, private val store: SessionStore) : ViewModel() {
    var busy by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
        private set

    private val _done = Channel<Unit>(Channel.BUFFERED)
    val done = _done.receiveAsFlow()

    fun submit(register: Boolean, username: String, password: String, confirm: String) {
        viewModelScope.launch {
            busy = true
            error = null
            runCatching {
                if (register) api.register(username.trim(), password, confirm) else api.login(username.trim(), password)
            }
                .onSuccess {
                    store.signIn(it)
                    _done.send(Unit)
                }
                .onFailure { error = it.userMessage() }
            busy = false
        }
    }
}
