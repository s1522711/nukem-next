package com.nukemnext.app.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException

/** A request the server refused. [stage] is "cart" or "payment" for checkout errors. */
class ApiException(message: String, val status: Int, val stage: String? = null) : Exception(message)

/**
 * Talks to the Next.js app's /api/v1 routes. Every call throws [ApiException] for an error the
 * server explained, or [IOException] when the network failed.
 */
class NukemApi(
    baseUrl: String,
    private val client: OkHttpClient,
    private val session: SessionStore,
) {
    private val api = "${baseUrl.trimEnd('/')}/api/v1/"
    private val jsonType = "application/json".toMediaType()

    val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
        encodeDefaults = true
    }

    suspend fun items(): List<Item> = get<ItemsResponse>("items").items

    suspend fun item(itemCode: String): ItemDetail = get("items/${encode(itemCode)}")

    suspend fun saveReview(itemCode: String, blastRadius: Int, subtlety: Int, body: String) {
        send<JsonObject>(
            "PUT",
            "items/${encode(itemCode)}/reviews",
            buildJsonObject {
                put("blastRadius", blastRadius)
                put("subtlety", subtlety)
                put("body", body)
            },
        )
    }

    suspend fun deleteReview(id: Int) {
        send<JsonObject>("DELETE", "reviews/$id", null)
    }

    suspend fun login(username: String, password: String): AuthResponse =
        send("POST", "auth/login", buildJsonObject {
            put("username", username)
            put("password", password)
        })

    suspend fun register(username: String, password: String, confirmPassword: String): AuthResponse =
        send("POST", "auth/register", buildJsonObject {
            put("username", username)
            put("password", password)
            put("confirmPassword", confirmPassword)
        })

    suspend fun me(): MeResponse = get("me")

    suspend fun changePassword(current: String, new: String, confirm: String): TokenResponse =
        send("POST", "me/password", buildJsonObject {
            put("currentPassword", current)
            put("newPassword", new)
            put("confirmPassword", confirm)
        })

    suspend fun orders(): List<Order> = get<OrdersResponse>("orders").orders

    suspend fun order(id: Int): Order = get<OrderResponse>("orders/$id").order

    suspend fun previewCoupon(code: String, subtotal: Double): CouponPreview =
        send("POST", "coupons/preview", buildJsonObject {
            put("code", code)
            put("subtotal", subtotal)
        })

    suspend fun checkout(request: CheckoutRequest): CheckoutResponse =
        send("POST", "checkout", json.encodeToJsonElement(CheckoutRequest.serializer(), request) as JsonObject)

    suspend fun defcon(): Defcon = get("defcon")

    suspend fun grantClearance(): ClearanceResponse = send("POST", "clearance", JsonObject(emptyMap()))

    private suspend inline fun <reified T> get(path: String): T = send("GET", path, null)

    private suspend inline fun <reified T> send(method: String, path: String, body: JsonObject?): T {
        val text = execute(method, path, body?.let { json.encodeToString(JsonObject.serializer(), it) })
        return json.decodeFromString(text)
    }

    private suspend fun execute(method: String, path: String, body: String?): String = withContext(Dispatchers.IO) {
        val token = session.currentToken()
        val requestBody: RequestBody? = body?.toRequestBody(jsonType)
        val request = Request.Builder()
            .url((api + path).toHttpUrl())
            .method(method, requestBody)
            .header("Accept", "application/json")
            .apply {
                if (token != null) header("Authorization", "Bearer $token")
                if (session.hasClearance()) header("X-Nukem-Clearance", "granted")
            }
            .build()

        client.newCall(request).execute().use { response ->
            val text = response.body.string()
            if (!response.isSuccessful) {
                val error = runCatching { json.decodeFromString<ErrorBody>(text) }.getOrNull()
                if (response.code == 401 && token != null) session.signOut()
                throw ApiException(error?.error ?: "Server error (${response.code})", response.code, error?.stage)
            }
            text
        }
    }

    private fun encode(segment: String) = java.net.URLEncoder.encode(segment, "UTF-8").replace("+", "%20")
}

/** A short message for a failed call, suitable for a snackbar. */
fun Throwable.userMessage(): String = when (this) {
    is ApiException -> message ?: "Something went wrong"
    is IOException -> "Can't reach command. Check your connection."
    else -> message ?: "Something went wrong"
}
