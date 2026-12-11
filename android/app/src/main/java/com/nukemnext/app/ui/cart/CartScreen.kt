package com.nukemnext.app.ui.cart

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.outlined.RemoveShoppingCart
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Surface
import androidx.compose.material3.SwipeToDismissBox
import androidx.compose.material3.SwipeToDismissBoxValue
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberSwipeToDismissBoxState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nukemnext.app.NukemApplication
import com.nukemnext.app.data.CartItem
import com.nukemnext.app.data.Pricing
import com.nukemnext.app.ui.components.MessageState
import com.nukemnext.app.ui.components.ProductImage
import com.nukemnext.app.ui.components.formatMoney
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CartScreen(onOpenItem: (String) -> Unit, onCheckout: () -> Unit, onBrowse: () -> Unit) {
    val cart = (LocalContext.current.applicationContext as NukemApplication).cart
    val items by cart.items.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

    fun removeWithUndo(item: CartItem) {
        cart.remove(item.itemCode)
        scope.launch {
            snackbar.currentSnackbarData?.dismiss()
            val result = snackbar.showSnackbar("${item.itemName} removed", "Undo", duration = SnackbarDuration.Short)
            if (result == SnackbarResult.ActionPerformed) cart.restore(item)
        }
    }

    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = { LargeTopAppBar(title = { Text("Cart") }, scrollBehavior = scrollBehavior) },
        bottomBar = { if (items.isNotEmpty()) CartSummary(items, onCheckout) },
    ) { padding ->
        if (items.isEmpty()) {
            MessageState(
                Icons.Outlined.RemoveShoppingCart,
                "Your cart is empty",
                "Nothing armed yet. The catalogue is waiting.",
                Modifier.padding(padding),
            ) { Button(onClick = onBrowse) { Text("Browse assets") } }
        } else {
            LazyColumn(contentPadding = padding, modifier = Modifier.fillMaxSize()) {
                items(items, key = { it.itemCode }) { item ->
                    val dismissState = rememberSwipeToDismissBoxState()
                    SwipeToDismissBox(
                        state = dismissState,
                        enableDismissFromStartToEnd = false,
                        onDismiss = { removeWithUndo(item) },
                        backgroundContent = {
                            Box(
                                Modifier.fillMaxSize().background(MaterialTheme.colorScheme.errorContainer).padding(horizontal = 24.dp),
                                contentAlignment = Alignment.CenterEnd,
                            ) {
                                if (dismissState.dismissDirection == SwipeToDismissBoxValue.EndToStart) {
                                    Icon(Icons.Filled.Delete, "Remove", tint = MaterialTheme.colorScheme.onErrorContainer)
                                }
                            }
                        },
                    ) {
                        CartRow(
                            item = item,
                            onClick = { onOpenItem(item.itemCode) },
                            onQuantity = { q -> if (q < 1) removeWithUndo(item) else cart.setQuantity(item.itemCode, q) },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun CartRow(item: CartItem, onClick: () -> Unit, onQuantity: (Int) -> Unit) {
    ListItem(
        onClick = onClick,
        leadingContent = {
            ProductImage(item.imageUrl, null, Modifier.size(56.dp).clip(RoundedCornerShape(12.dp)))
        },
        supportingContent = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(formatMoney(item.price * item.quantity))
                if (item.highYield) Icon(Icons.Filled.Bolt, "High yield", Modifier.padding(start = 4.dp).size(16.dp), tint = MaterialTheme.colorScheme.tertiary)
            }
        },
        trailingContent = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { onQuantity(item.quantity - 1) }) {
                    Icon(if (item.quantity == 1) Icons.Filled.Delete else Icons.Filled.Remove, "Fewer")
                }
                Text(item.quantity.toString(), style = MaterialTheme.typography.titleMedium)
                IconButton(onClick = { onQuantity(item.quantity + 1) }, enabled = item.quantity < Pricing.MAX_QUANTITY) {
                    Icon(Icons.Filled.Add, "More")
                }
            }
        },
    ) { Text(item.itemName) }
}

@Composable
private fun CartSummary(items: List<CartItem>, onCheckout: () -> Unit) {
    Surface(tonalElevation = 3.dp, shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)) {
        Column(Modifier.fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            SummaryLine("Subtotal", formatMoney(Pricing.subtotal(items)))
            SummaryLine("Logistics & shipping", formatMoney(Pricing.shipping(items)))
            HorizontalDivider(Modifier.padding(vertical = 4.dp))
            SummaryLine("Total", formatMoney(Pricing.total(items)), emphasized = true)
            Spacer(Modifier.width(8.dp))
            Button(onClick = onCheckout, modifier = Modifier.fillMaxWidth().padding(top = 8.dp), contentPadding = PaddingValues(16.dp)) {
                Text("Checkout")
            }
        }
    }
}

@Composable
fun SummaryLine(label: String, value: String, emphasized: Boolean = false) {
    Row(Modifier.fillMaxWidth()) {
        Text(
            label,
            style = if (emphasized) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            modifier = Modifier.weight(1f),
        )
        Text(
            value,
            style = if (emphasized) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            fontWeight = if (emphasized) FontWeight.Bold else null,
            color = if (emphasized) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
        )
    }
}
