package com.nukemnext.app.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

private val Context.cartStore by preferencesDataStore(name = "cart")

@Serializable
data class CartItem(
    val itemCode: String,
    val itemName: String,
    val price: Double,
    val imageUrl: String? = null,
    val highYield: Boolean = false,
    val quantity: Int,
)

/** Same money rules as src/lib/pricing.ts on the server. */
object Pricing {
    const val SHIPPING_FEE = 100.0
    const val MAX_QUANTITY = 99

    fun subtotal(items: List<CartItem>) = items.sumOf { it.price * it.quantity }
    fun shipping(items: List<CartItem>) = if (items.isEmpty()) 0.0 else SHIPPING_FEE
    fun total(items: List<CartItem>, discount: Double = 0.0) = subtotal(items) - discount + shipping(items)
}

/** The cart lives on the phone, like the web cart lives in localStorage. */
class CartRepository(private val context: Context, private val scope: CoroutineScope) {
    private val key = stringPreferencesKey("items")
    private val json = Json { ignoreUnknownKeys = true }
    private val _items = MutableStateFlow<List<CartItem>>(emptyList())
    val items: StateFlow<List<CartItem>> = _items.asStateFlow()

    init {
        scope.launch {
            val raw = context.cartStore.data.first()[key]
            _items.value = raw?.let { runCatching { json.decodeFromString<List<CartItem>>(it) }.getOrNull() } ?: emptyList()
        }
    }

    fun add(item: Item, quantity: Int = 1) = update { items ->
        val existing = items.find { it.itemCode == item.itemCode }
        if (existing != null) {
            items.map {
                if (it.itemCode == item.itemCode) it.copy(quantity = (it.quantity + quantity).coerceAtMost(Pricing.MAX_QUANTITY)) else it
            }
        } else {
            items + CartItem(item.itemCode, item.itemName, item.price, item.imageUrl, item.highYield, quantity)
        }
    }

    fun setQuantity(itemCode: String, quantity: Int) = update { items ->
        if (quantity < 1) items.filterNot { it.itemCode == itemCode }
        else items.map { if (it.itemCode == itemCode) it.copy(quantity = quantity.coerceAtMost(Pricing.MAX_QUANTITY)) else it }
    }

    fun remove(itemCode: String) = update { items -> items.filterNot { it.itemCode == itemCode } }

    fun restore(item: CartItem) = update { items -> if (items.any { it.itemCode == item.itemCode }) items else items + item }

    fun clear() = update { emptyList() }

    private fun update(change: (List<CartItem>) -> List<CartItem>) {
        val next = change(_items.value)
        _items.value = next
        scope.launch { context.cartStore.edit { it[key] = json.encodeToString(next) } }
    }
}
