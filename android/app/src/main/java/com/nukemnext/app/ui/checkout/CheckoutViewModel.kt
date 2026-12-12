package com.nukemnext.app.ui.checkout

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nukemnext.app.data.CartLine
import com.nukemnext.app.data.CartRepository
import com.nukemnext.app.data.CheckoutRequest
import com.nukemnext.app.data.CouponPreview
import com.nukemnext.app.data.NukemApi
import com.nukemnext.app.data.Pricing
import com.nukemnext.app.data.UnlockedAchievement
import com.nukemnext.app.data.userMessage
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch
import kotlin.math.abs

enum class PaymentMethod { Card, Crypto }

private const val KEY_WINDOW_MS = 1000L

/** Same list as the server: these destinations are refused at checkout. */
val BANNED_COUNTRIES = setOf("FR", "GF", "PF", "TF", "DE", "GI", "PT", "ES", "GB")

class CheckoutViewModel(
    private val api: NukemApi,
    private val cart: CartRepository,
    private val announcements: MutableStateFlow<List<UnlockedAchievement>>,
) : ViewModel() {
    val items = cart.items

    var firstName by mutableStateOf("")
    var lastName by mutableStateOf("")
    var email by mutableStateOf("")
    var country by mutableStateOf<String?>(null)
    var address by mutableStateOf("")
    var zip by mutableStateOf("")
    var payment by mutableStateOf(PaymentMethod.Card)
    var cardNumber by mutableStateOf("")
    var cryptoWallet by mutableStateOf("")
    var cryptoTx by mutableStateOf("")
    var couponInput by mutableStateOf("")

    var coupon by mutableStateOf<CouponPreview?>(null)
        private set
    var couponError by mutableStateOf<String?>(null)
        private set
    var checkingCoupon by mutableStateOf(false)
        private set
    var placing by mutableStateOf(false)
        private set

    /** Press times of the two launch keys, for the two-person rule on high-yield orders. */
    var keyA by mutableStateOf<Long?>(null)
        private set
    var keyB by mutableStateOf<Long?>(null)
        private set

    /** Field-level problems, shown once the customer tries to place the order. */
    var showErrors by mutableStateOf(false)
        private set

    sealed interface Event {
        data class Message(val text: String) : Event
        data class Placed(val orderId: Int) : Event
    }

    private val _events = Channel<Event>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    val needsLaunchKeys get() = items.value.any { it.highYield }
    val keysArmed get() = keyA != null && keyB != null && abs(keyA!! - keyB!!) <= KEY_WINDOW_MS

    val subtotal get() = Pricing.subtotal(items.value)
    val discount get() = coupon?.discount ?: 0.0
    val total get() = Pricing.total(items.value, discount)

    fun fieldError(field: String): String? {
        if (!showErrors) return null
        fun len(v: String) = v.trim().length in 3..50
        return when (field) {
            "firstName" -> if (!len(firstName)) "3 to 50 characters" else null
            "lastName" -> if (!len(lastName)) "3 to 50 characters" else null
            "email" -> if (!len(email) || '@' !in email || '.' !in email) "Enter a valid email" else null
            "country" -> when {
                country == null -> "Choose a destination"
                country in BANNED_COUNTRIES -> "Shipping here is banned by company policy"
                else -> null
            }
            "address" -> if (!len(address)) "3 to 50 characters" else null
            "zip" -> if (!len(zip)) "3 to 50 characters" else null
            "card" -> if (payment == PaymentMethod.Card && cardNumber.filter(Char::isDigit).length < 15) "Enter a full card number" else null
            "wallet" -> if (payment == PaymentMethod.Crypto && cryptoWallet.length < 5) "At least 5 characters" else null
            "tx" -> if (payment == PaymentMethod.Crypto && cryptoTx.length < 10) "At least 10 characters" else null
            else -> null
        }
    }

    private val fields = listOf("firstName", "lastName", "email", "country", "address", "zip", "card", "wallet", "tx")

    private var keyTimeout: Job? = null

    /**
     * Both keys must be turned within one second of each other, like the website's two-person rule.
     * Holding one in each thumb works, and so do two quick taps. A lone key springs back after a second.
     */
    fun turnKey(which: Char, at: Long) {
        if (keysArmed) return
        val other = if (which == 'A') keyB else keyA
        if (other != null && abs(at - other) > KEY_WINDOW_MS) {
            if (which == 'A') keyB = null else keyA = null
        }
        if (which == 'A') keyA = at else keyB = at
        keyTimeout?.cancel()
        if (!keysArmed) {
            keyTimeout = viewModelScope.launch {
                delay(KEY_WINDOW_MS)
                if (!keysArmed) {
                    keyA = null
                    keyB = null
                }
            }
        }
    }

    fun applyCoupon() {
        val code = couponInput.trim()
        if (code.isEmpty()) return
        viewModelScope.launch {
            checkingCoupon = true
            couponError = null
            runCatching { api.previewCoupon(code, subtotal) }
                .onSuccess { coupon = it }
                .onFailure {
                    coupon = null
                    couponError = it.userMessage()
                }
            checkingCoupon = false
        }
    }

    fun removeCoupon() {
        coupon = null
        couponInput = ""
        couponError = null
    }

    fun placeOrder() {
        showErrors = true
        if (fields.any { fieldError(it) != null }) {
            viewModelScope.launch { _events.send(Event.Message("Check the highlighted fields")) }
            return
        }
        if (needsLaunchKeys && !keysArmed) {
            viewModelScope.launch { _events.send(Event.Message("Two-person rule: turn both launch keys within one second")) }
            return
        }
        val request = CheckoutRequest(
            cartItems = items.value.map { CartLine(it.itemCode, it.quantity) },
            firstName = firstName.trim(),
            lastName = lastName.trim(),
            email = email.trim(),
            country = country!!,
            address = address.trim(),
            zip = zip.trim(),
            paymentMethod = if (payment == PaymentMethod.Crypto) "crypto" else "card",
            ccNumber = cardNumber.takeIf { payment == PaymentMethod.Card },
            cryptoWallet = cryptoWallet.takeIf { payment == PaymentMethod.Crypto },
            cryptoTx = cryptoTx.takeIf { payment == PaymentMethod.Crypto },
            couponCode = coupon?.code,
            keyA = keyA.takeIf { needsLaunchKeys },
            keyB = keyB.takeIf { needsLaunchKeys },
        )
        viewModelScope.launch {
            placing = true
            runCatching { api.checkout(request) }
                .onSuccess { result ->
                    cart.clear()
                    if (result.unlockedAchievements.isNotEmpty()) announcements.value = result.unlockedAchievements
                    _events.send(Event.Placed(result.orderId))
                }
                .onFailure {
                    keyA = null
                    keyB = null
                    _events.send(Event.Message(it.userMessage()))
                }
            placing = false
        }
    }
}
