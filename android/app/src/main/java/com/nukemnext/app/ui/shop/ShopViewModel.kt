package com.nukemnext.app.ui.shop

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nukemnext.app.data.Defcon
import com.nukemnext.app.data.Item
import com.nukemnext.app.data.NukemApi
import com.nukemnext.app.data.SessionStore
import com.nukemnext.app.data.userMessage
import com.nukemnext.app.ui.components.Loadable
import kotlinx.coroutines.async
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch

class ShopViewModel(private val api: NukemApi, private val session: SessionStore) : ViewModel() {
    private val _items = MutableStateFlow<Loadable<List<Item>>>(Loadable.Loading)
    val items: StateFlow<Loadable<List<Item>>> = _items.asStateFlow()

    private val _defcon = MutableStateFlow<Defcon?>(null)
    val defcon: StateFlow<Defcon?> = _defcon.asStateFlow()

    private val _refreshing = MutableStateFlow(false)
    val refreshing: StateFlow<Boolean> = _refreshing.asStateFlow()

    /** One-off messages for the snackbar. */
    private val _messages = Channel<String>(Channel.BUFFERED)
    val messages = _messages.receiveAsFlow()

    /** Set when clearance is granted, so the screen can open the classified item. */
    private val _openItem = Channel<String>(Channel.BUFFERED)
    val openItem = _openItem.receiveAsFlow()

    private var titleTaps = 0

    init {
        load()
    }

    fun refresh() {
        _refreshing.value = true
        load()
    }

    fun retry() {
        _items.value = Loadable.Loading
        load()
    }

    private fun load() {
        viewModelScope.launch {
            val defcon = async { runCatching { api.defcon() }.getOrNull() }
            runCatching { api.items() }
                .onSuccess { _items.value = Loadable.Ready(it) }
                .onFailure { error ->
                    // Keep showing the old list on a failed refresh; just say what went wrong.
                    if (_items.value is Loadable.Ready) _messages.send(error.userMessage())
                    else _items.value = Loadable.Failed(error.userMessage())
                }
            _defcon.value = defcon.await() ?: _defcon.value
            _refreshing.value = false
        }
    }

    /**
     * The app's Konami code: tap the title seven times, like unlocking Android's developer options.
     */
    fun onTitleTapped() {
        if (session.hasClearance()) {
            if (++titleTaps >= 3) {
                titleTaps = 0
                viewModelScope.launch { _messages.send("No need, you already have clearance.") }
            }
            return
        }
        titleTaps++
        val remaining = 7 - titleTaps
        viewModelScope.launch {
            when {
                remaining in 1..3 -> _messages.send(
                    "You are now $remaining ${if (remaining == 1) "step" else "steps"} away from clearance.",
                )
                remaining <= 0 -> {
                    titleTaps = 0
                    session.grantClearance()
                    _messages.send("Clearance granted. This asset does not exist.")
                    val code = runCatching { api.grantClearance().itemCode }.getOrNull()
                    load()
                    if (code != null) _openItem.send(code)
                }
            }
        }
    }
}
