package com.nukemnext.app.ui.orders

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nukemnext.app.data.Order
import com.nukemnext.app.ui.appViewModel
import com.nukemnext.app.ui.cart.SummaryLine
import com.nukemnext.app.ui.components.ErrorState
import com.nukemnext.app.ui.components.Loadable
import com.nukemnext.app.ui.components.LoadingState
import com.nukemnext.app.ui.components.MessageState
import com.nukemnext.app.ui.components.SectionHeader
import com.nukemnext.app.ui.components.formatDate
import com.nukemnext.app.ui.components.formatDateTime
import com.nukemnext.app.ui.components.formatMoney
import com.nukemnext.app.ui.components.formatTime
import com.nukemnext.app.ui.components.padOrderId

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrdersScreen(onOpenOrder: (Int) -> Unit, onSignIn: () -> Unit) {
    val vm = appViewModel { OrdersViewModel(it.api, it.session) }
    val session by vm.session.collectAsStateWithLifecycle()
    val orders by vm.orders.collectAsStateWithLifecycle()
    val refreshing by vm.refreshing.collectAsStateWithLifecycle()
    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        topBar = { LargeTopAppBar(title = { Text("Orders") }, scrollBehavior = scrollBehavior) },
    ) { padding ->
        if (session == null) {
            MessageState(Icons.Outlined.Lock, "Sign in to see your orders", null, Modifier.padding(padding)) {
                Button(onClick = onSignIn) { Text("Sign in") }
            }
            return@Scaffold
        }
        when (val state = orders) {
            Loadable.Loading -> LoadingState(Modifier.padding(padding))
            is Loadable.Failed -> ErrorState(state.message, vm::load, Modifier.padding(padding))
            is Loadable.Ready -> PullToRefreshBox(
                isRefreshing = refreshing,
                onRefresh = vm::refresh,
                modifier = Modifier.fillMaxSize().padding(top = padding.calculateTopPadding()),
            ) {
                if (state.value.isEmpty()) {
                    MessageState(
                        Icons.Outlined.Inventory2,
                        "No orders yet",
                        "Your procurement history will show up here.",
                        Modifier.verticalScroll(rememberScrollState()),
                    )
                } else {
                    LazyColumn(Modifier.fillMaxSize()) {
                        items(state.value, key = { it.id }) { order -> OrderRow(order, onClick = { onOpenOrder(order.id) }) }
                    }
                }
            }
        }
    }
}

@Composable
private fun OrderRow(order: Order, onClick: () -> Unit) {
    ListItem(
        onClick = onClick,
        leadingContent = {
            Surface(
                shape = CircleShape,
                color = if (order.shipment.delivered) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.tertiaryContainer,
                modifier = Modifier.size(40.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(if (order.shipment.delivered) Icons.Filled.CheckCircle else Icons.Filled.LocalShipping, null, Modifier.size(20.dp))
                }
            }
        },
        overlineContent = { Text("${padOrderId(order.id)} · ${formatDate(order.createdAt)}") },
        supportingContent = { Text(if (order.shipment.delivered) "Delivered" else order.shipment.history.firstOrNull()?.message ?: "") },
        trailingContent = { Text(formatMoney(order.total), style = MaterialTheme.typography.titleSmall) },
    ) { Text(order.items.joinToString { "${it.quantity}× ${it.itemName}" }, maxLines = 2) }
    HorizontalDivider(Modifier.padding(start = 72.dp))
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrderScreen(orderId: Int, justPlaced: Boolean, onBack: () -> Unit) {
    val vm = appViewModel(key = "order-$orderId") { OrderViewModel(orderId, it.api) }
    val state by vm.order.collectAsStateWithLifecycle()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Order ${padOrderId(orderId)}") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } },
            )
        },
    ) { padding ->
        when (val s = state) {
            Loadable.Loading -> LoadingState(Modifier.padding(padding))
            is Loadable.Failed -> ErrorState(s.message, vm::retry, Modifier.padding(padding))
            is Loadable.Ready -> OrderContent(s.value, justPlaced, Modifier.padding(padding))
        }
    }
}

@Composable
private fun OrderContent(order: Order, justPlaced: Boolean, modifier: Modifier) {
    Column(modifier.verticalScroll(rememberScrollState()).padding(bottom = 24.dp)) {
        if (justPlaced) {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
                modifier = Modifier.fillMaxWidth().padding(16.dp),
            ) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.CheckCircle, null, Modifier.size(32.dp))
                    Column(Modifier.padding(start = 16.dp)) {
                        Text("Order secured", style = MaterialTheme.typography.titleMedium)
                        Text("Express shipping: the whole trip takes two minutes.", style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }

        SectionHeader("Shipment")
        Column(Modifier.padding(horizontal = 16.dp)) {
            LinearProgressIndicator(
                progress = { order.shipment.progress.toFloat() },
                modifier = Modifier.fillMaxWidth().height(8.dp),
            )
            Text(
                if (order.shipment.delivered) "Delivered to ${order.country}" else "En route to ${order.country}",
                style = MaterialTheme.typography.labelLarge,
                modifier = Modifier.padding(top = 8.dp),
            )
        }
        order.shipment.history.forEachIndexed { index, event ->
            Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
                Surface(
                    shape = CircleShape,
                    color = if (index == 0) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant,
                    modifier = Modifier.padding(top = 6.dp).size(10.dp),
                ) {}
                Column(Modifier.padding(start = 16.dp)) {
                    Text(
                        event.message,
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = if (index == 0) FontWeight.SemiBold else null,
                    )
                    Text(
                        "${event.code.replace('_', ' ')} · ${formatTime(event.at)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }

        SectionHeader("Items")
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        ) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                order.items.forEach {
                    SummaryLine("${it.quantity} × ${it.itemName}", if (it.price == 0.0) "Free" else formatMoney(it.price * it.quantity))
                }
                if (order.discount > 0) SummaryLine("Coupon ${order.couponCode ?: ""}", "−" + formatMoney(order.discount))
                SummaryLine("Logistics & shipping", formatMoney(100.0))
                HorizontalDivider(Modifier.padding(vertical = 4.dp))
                SummaryLine("Total", formatMoney(order.total), emphasized = true)
            }
        }

        SectionHeader("Details")
        Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            SummaryLine("Placed", formatDateTime(order.createdAt))
            SummaryLine("Recipient", order.name)
            SummaryLine("Paid with", "•••• ${order.last4}")
        }
        Box(Modifier.width(1.dp))
    }
}
