package com.nukemnext.app.ui.product

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nukemnext.app.data.CartRepository
import com.nukemnext.app.data.ItemDetail
import com.nukemnext.app.data.NukemApi
import com.nukemnext.app.data.SessionStore
import com.nukemnext.app.data.userMessage
import com.nukemnext.app.ui.components.Loadable
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch

class ProductViewModel(
    private val itemCode: String,
    private val api: NukemApi,
    private val cart: CartRepository,
    session: SessionStore,
) : ViewModel() {
    private val _detail = MutableStateFlow<Loadable<ItemDetail>>(Loadable.Loading)
    val detail: StateFlow<Loadable<ItemDetail>> = _detail.asStateFlow()

    val session = session.session

    private val _saving = MutableStateFlow(false)
    val saving: StateFlow<Boolean> = _saving.asStateFlow()

    sealed interface Event {
        data class Message(val text: String) : Event
        data object AddedToCart : Event
        data object ReviewSaved : Event
    }

    private val _events = Channel<Event>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    init {
        load()
    }

    fun load() {
        viewModelScope.launch {
            if (_detail.value !is Loadable.Ready) _detail.value = Loadable.Loading
            runCatching { api.item(itemCode) }
                .onSuccess { _detail.value = Loadable.Ready(it) }
                .onFailure { _detail.value = Loadable.Failed(it.userMessage()) }
        }
    }

    fun addToCart(quantity: Int) {
        val item = (_detail.value as? Loadable.Ready)?.value?.item ?: return
        cart.add(item, quantity)
        viewModelScope.launch { _events.send(Event.AddedToCart) }
    }

    fun saveReview(blastRadius: Int, subtlety: Int, body: String) {
        viewModelScope.launch {
            _saving.value = true
            runCatching { api.saveReview(itemCode, blastRadius, subtlety, body) }
                .onSuccess {
                    _events.send(Event.ReviewSaved)
                    _events.send(Event.Message("Field report filed"))
                    load()
                }
                .onFailure { _events.send(Event.Message(it.userMessage())) }
            _saving.value = false
        }
    }

    fun deleteReview(id: Int) {
        viewModelScope.launch {
            runCatching { api.deleteReview(id) }
                .onSuccess {
                    _events.send(Event.Message("Field report deleted"))
                    load()
                }
                .onFailure { _events.send(Event.Message(it.userMessage())) }
        }
    }
}
