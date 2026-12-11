package com.nukemnext.app

import com.nukemnext.app.data.CartItem
import com.nukemnext.app.data.Pricing
import org.junit.Assert.assertEquals
import org.junit.Test

class PricingTest {
    private fun line(price: Double, quantity: Int) = CartItem("X$price", "Item", price, quantity = quantity)

    @Test
    fun emptyCartCostsNothing() {
        assertEquals(0.0, Pricing.total(emptyList()), 0.0)
    }

    @Test
    fun shippingIsAddedOnce() {
        val items = listOf(line(50.0, 2), line(1500.0, 1))
        assertEquals(1600.0, Pricing.subtotal(items), 0.0)
        assertEquals(1700.0, Pricing.total(items), 0.0)
    }

    @Test
    fun discountComesOffBeforeShipping() {
        assertEquals(190.0, Pricing.total(listOf(line(100.0, 1)), discount = 10.0), 0.0)
    }
}
