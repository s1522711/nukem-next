package com.nukemnext.app.data

import kotlinx.serialization.Serializable

@Serializable
data class Flair(
    val text: String,
    val background: String,
    val foreground: String,
    val link: String? = null,
)

@Serializable
data class Item(
    val id: Int,
    val itemCode: String,
    val itemName: String,
    val price: Double,
    val imageUrl: String? = null,
    val highYield: Boolean = false,
    val classified: Boolean = false,
    val flair: Flair? = null,
)

@Serializable
data class ItemsResponse(val items: List<Item>)

@Serializable
data class Ratings(val count: Int, val blastRadius: Double? = null, val subtlety: Double? = null)

@Serializable
data class Review(
    val id: Int,
    val username: String,
    val blastRadius: Int,
    val subtlety: Int,
    val body: String,
    val verified: Boolean,
    val mine: Boolean,
    val canDelete: Boolean,
    val updatedAt: String,
)

@Serializable
data class ItemDetail(
    val item: Item,
    val ratings: Ratings,
    val reviews: List<Review>,
    val related: List<Item>,
)

@Serializable
data class User(val id: Int, val username: String, val admin: Boolean)

@Serializable
data class AuthResponse(val token: String, val user: User)

@Serializable
data class TokenResponse(val token: String)

@Serializable
data class Achievement(
    val id: String,
    val name: String,
    val description: String,
    val unlocked: Boolean,
    val unlockedAt: String? = null,
)

@Serializable
data class MeResponse(val user: User, val achievements: List<Achievement>)

@Serializable
data class OrderLine(val itemCode: String, val itemName: String, val price: Double, val quantity: Int)

@Serializable
data class ShipmentEvent(val code: String, val message: String, val at: String)

@Serializable
data class Shipment(val progress: Double, val delivered: Boolean, val history: List<ShipmentEvent>)

@Serializable
data class Order(
    val id: Int,
    val total: Double,
    val discount: Double,
    val couponCode: String? = null,
    val name: String,
    val country: String,
    val last4: String,
    val createdAt: String,
    val items: List<OrderLine>,
    val shipment: Shipment,
)

@Serializable
data class OrdersResponse(val orders: List<Order>)

@Serializable
data class OrderResponse(val order: Order)

@Serializable
data class CouponPreview(
    val code: String,
    val label: String,
    val discount: Double,
    val freeItemName: String? = null,
)

@Serializable
data class CartLine(val itemCode: String, val quantity: Int)

@Serializable
data class CheckoutRequest(
    val cartItems: List<CartLine>,
    val firstName: String,
    val lastName: String,
    val email: String,
    val country: String,
    val address: String,
    val zip: String,
    val paymentMethod: String,
    val ccNumber: String? = null,
    val cryptoWallet: String? = null,
    val cryptoTx: String? = null,
    val couponCode: String? = null,
    val keyA: Long? = null,
    val keyB: Long? = null,
)

@Serializable
data class UnlockedAchievement(val name: String, val description: String)

@Serializable
data class CheckoutResponse(val orderId: Int, val unlockedAchievements: List<UnlockedAchievement> = emptyList())

@Serializable
data class Defcon(
    val level: Int,
    val label: String,
    val summary: String,
    val directive: String,
    val ordersLast24h: Int,
    val override: Boolean,
)

@Serializable
data class ClearanceResponse(val itemCode: String? = null)

@Serializable
internal data class ErrorBody(val error: String? = null, val stage: String? = null)
