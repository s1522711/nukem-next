package com.nukemnext.app.ui.orders

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nukemnext.app.data.NukemApi
import com.nukemnext.app.data.Order
import com.nukemnext.app.data.SessionStore
import com.nukemnext.app.data.userMessage
import com.nukemnext.app.ui.components.Loadable
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChangedBy
import kotlinx.coroutines.launch

class OrdersViewModel(private val api: NukemApi, session: SessionStore) : ViewModel() {
    val session = session.session

    private val _orders = MutableStateFlow<Loadable<List<Order>>>(Loadable.Loading)
    val orders: StateFlow<Loadable<List<Order>>> = _orders.asStateFlow()

    private val _refreshing = MutableStateFlow(false)
    val refreshing: StateFlow<Boolean> = _refreshing.asStateFlow()

    init {
        // Reload whenever someone signs in or out.
        viewModelScope.launch {
            session.session.distinctUntilChangedBy { it?.user?.id }.collect { if (it != null) load() }
        }
    }

    fun refresh() {
        _refreshing.value = true
        load()
    }

    fun load() {
        viewModelScope.launch {
            runCatching { api.orders() }
                .onSuccess { _orders.value = Loadable.Ready(it) }
                .onFailure { if (_orders.value !is Loadable.Ready) _orders.value = Loadable.Failed(it.userMessage()) }
            _refreshing.value = false
        }
    }
}

/** One order, refreshed every few seconds while it is still on its way. */
class OrderViewModel(private val id: Int, private val api: NukemApi) : ViewModel() {
    private val _order = MutableStateFlow<Loadable<Order>>(Loadable.Loading)
    val order: StateFlow<Loadable<Order>> = _order.asStateFlow()

    init {
        viewModelScope.launch {
            while (true) {
                runCatching { api.order(id) }
                    .onSuccess { _order.value = Loadable.Ready(it) }
                    .onFailure { if (_order.value !is Loadable.Ready) _order.value = Loadable.Failed(it.userMessage()) }
                val current = (_order.value as? Loadable.Ready)?.value
                if (current == null || current.shipment.delivered) break
                delay(5_000)
            }
        }
    }

    fun retry() {
        _order.value = Loadable.Loading
        viewModelScope.launch {
            runCatching { api.order(id) }
                .onSuccess { _order.value = Loadable.Ready(it) }
                .onFailure { _order.value = Loadable.Failed(it.userMessage()) }
        }
    }
}
