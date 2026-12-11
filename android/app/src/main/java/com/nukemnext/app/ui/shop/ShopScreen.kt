package com.nukemnext.app.ui.shop

import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nukemnext.app.data.Defcon
import com.nukemnext.app.data.Item
import com.nukemnext.app.ui.appViewModel
import com.nukemnext.app.ui.components.ErrorState
import com.nukemnext.app.ui.components.FlairBadge
import com.nukemnext.app.ui.components.Loadable
import com.nukemnext.app.ui.components.LoadingState
import com.nukemnext.app.ui.components.ProductImage
import com.nukemnext.app.ui.components.formatMoney

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ShopScreen(onOpenItem: (String) -> Unit) {
    val vm = appViewModel { ShopViewModel(it.api, it.session) }
    val items by vm.items.collectAsStateWithLifecycle()
    val defcon by vm.defcon.collectAsStateWithLifecycle()
    val refreshing by vm.refreshing.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

    LaunchedEffect(vm) { vm.messages.collect { snackbar.currentSnackbarData?.dismiss(); snackbar.showSnackbar(it) } }
    LaunchedEffect(vm) { vm.openItem.collect(onOpenItem) }

    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            LargeTopAppBar(
                title = {
                    Text(
                        "Nukem",
                        modifier = Modifier.clickable(
                            interactionSource = remember { MutableInteractionSource() },
                            indication = null,
                            onClick = vm::onTitleTapped,
                        ),
                    )
                },
                actions = { defcon?.let { DefconChip(it) } },
                scrollBehavior = scrollBehavior,
            )
        },
    ) { padding ->
        when (val state = items) {
            Loadable.Loading -> LoadingState(Modifier.padding(padding))
            is Loadable.Failed -> ErrorState(state.message, vm::retry, Modifier.padding(padding))
            is Loadable.Ready -> PullToRefreshBox(
                isRefreshing = refreshing,
                onRefresh = vm::refresh,
                modifier = Modifier.fillMaxSize().padding(top = padding.calculateTopPadding()),
            ) {
                LazyVerticalGrid(
                    columns = GridCells.Adaptive(minSize = 168.dp),
                    contentPadding = PaddingValues(16.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    defcon?.let { level ->
                        item(span = { GridItemSpan(maxLineSpan) }) { DefconCard(level) }
                    }
                    item(span = { GridItemSpan(maxLineSpan) }) {
                        Text(
                            "Available assets",
                            style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.padding(top = 4.dp),
                        )
                    }
                    items(state.value, key = { it.itemCode }) { item ->
                        ItemCard(item, onClick = { onOpenItem(item.itemCode) })
                    }
                }
            }
        }
    }
}

@Composable
private fun ItemCard(item: Item, onClick: () -> Unit) {
    ElevatedCard(onClick = onClick) {
        Box {
            ProductImage(item.imageUrl, item.itemName, Modifier.fillMaxWidth().aspectRatio(1f))
            item.flair?.let { FlairBadge(it, Modifier.align(Alignment.TopEnd).padding(8.dp)) }
            if (item.classified) {
                Surface(
                    color = MaterialTheme.colorScheme.errorContainer,
                    contentColor = MaterialTheme.colorScheme.onErrorContainer,
                    shape = CircleShape,
                    modifier = Modifier.align(Alignment.TopStart).padding(8.dp),
                ) {
                    Icon(Icons.Filled.Lock, "Classified", Modifier.padding(6.dp).size(16.dp))
                }
            }
        }
        Column(Modifier.padding(12.dp)) {
            Text(item.itemName, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    formatMoney(item.price),
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.weight(1f),
                )
                if (item.highYield) {
                    Icon(Icons.Filled.Bolt, "High yield", Modifier.size(18.dp), tint = MaterialTheme.colorScheme.tertiary)
                }
            }
        }
    }
}

/** DEFCON 5 is calm (low alert), DEFCON 1 is maximum readiness. */
@Composable
fun defconColor(level: Int): Color = when (level) {
    5 -> MaterialTheme.colorScheme.primary
    4 -> Color(0xFF4ADE80)
    3 -> Color(0xFFFACC15)
    2 -> Color(0xFFFB923C)
    else -> MaterialTheme.colorScheme.error
}

@Composable
private fun DefconChip(defcon: Defcon) {
    AssistChip(
        onClick = {},
        label = { Text("DEFCON ${defcon.level}") },
        leadingIcon = {
            Surface(color = defconColor(defcon.level), shape = CircleShape, modifier = Modifier.size(10.dp)) {}
        },
        colors = AssistChipDefaults.assistChipColors(labelColor = defconColor(defcon.level)),
        modifier = Modifier.padding(end = 8.dp),
    )
}

@Composable
private fun DefconCard(defcon: Defcon) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerHigh)) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(
                defcon.level.toString(),
                style = MaterialTheme.typography.displayMedium,
                color = defconColor(defcon.level),
                fontWeight = FontWeight.Bold,
            )
            Column(Modifier.padding(start = 16.dp)) {
                Text("DEFCON ${defcon.level}: ${defcon.label}", style = MaterialTheme.typography.titleSmall)
                Text(defcon.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(
                    "${defcon.ordersLast24h} orders in the last 24 hours" + if (defcon.override) " (set by command)" else "",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
        }
    }
}
