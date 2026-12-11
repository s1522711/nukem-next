package com.nukemnext.app.ui.product

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AddShoppingCart
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.BottomAppBar
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nukemnext.app.data.Item
import com.nukemnext.app.data.ItemDetail
import com.nukemnext.app.data.Review
import com.nukemnext.app.ui.appViewModel
import com.nukemnext.app.ui.components.ErrorState
import com.nukemnext.app.ui.components.FlairBadge
import com.nukemnext.app.ui.components.Loadable
import com.nukemnext.app.ui.components.LoadingState
import com.nukemnext.app.ui.components.ProductImage
import com.nukemnext.app.ui.components.RatingPips
import com.nukemnext.app.ui.components.formatDate
import com.nukemnext.app.ui.components.formatMoney
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductScreen(
    itemCode: String,
    onBack: () -> Unit,
    onOpenItem: (String) -> Unit,
    onOpenCart: () -> Unit,
    onSignIn: () -> Unit,
) {
    val vm = appViewModel(key = "product-$itemCode") { ProductViewModel(itemCode, it.api, it.cart, it.session) }
    val state by vm.detail.collectAsStateWithLifecycle()
    val session by vm.session.collectAsStateWithLifecycle()
    val saving by vm.saving.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    var showReviewSheet by rememberSaveable { mutableStateOf(false) }
    var quantity by rememberSaveable { mutableIntStateOf(1) }

    LaunchedEffect(vm) {
        vm.events.collect { event ->
            when (event) {
                is ProductViewModel.Event.Message -> snackbar.showSnackbar(event.text)
                ProductViewModel.Event.ReviewSaved -> showReviewSheet = false
                ProductViewModel.Event.AddedToCart -> {
                    snackbar.currentSnackbarData?.dismiss()
                    val result = snackbar.showSnackbar("Added to cart", actionLabel = "View cart", duration = SnackbarDuration.Short)
                    if (result == SnackbarResult.ActionPerformed) onOpenCart()
                }
            }
        }
    }

    val detail = (state as? Loadable.Ready)?.value

    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            TopAppBar(
                title = { Text(detail?.item?.itemName ?: "", maxLines = 1, overflow = TextOverflow.Ellipsis) },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") }
                },
                actions = {
                    IconButton(onClick = onOpenCart) { Icon(Icons.Filled.ShoppingCart, "Cart") }
                },
            )
        },
        bottomBar = {
            if (detail != null) {
                BottomAppBar {
                    Row(Modifier.padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                        FilledTonalIconButton(onClick = { quantity-- }, enabled = quantity > 1) {
                            Icon(Icons.Filled.Remove, "Fewer")
                        }
                        Text(
                            quantity.toString(),
                            style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.width(40.dp),
                            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                        )
                        FilledTonalIconButton(onClick = { quantity++ }, enabled = quantity < 99) {
                            Icon(Icons.Filled.Add, "More")
                        }
                        Spacer(Modifier.width(16.dp))
                        Button(onClick = { vm.addToCart(quantity) }, modifier = Modifier.weight(1f)) {
                            Icon(Icons.Filled.AddShoppingCart, null, Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Add to cart")
                        }
                    }
                }
            }
        },
    ) { padding ->
        when (val s = state) {
            Loadable.Loading -> LoadingState(Modifier.padding(padding))
            is Loadable.Failed -> ErrorState(s.message, vm::load, Modifier.padding(padding))
            is Loadable.Ready -> ProductContent(
                detail = s.value,
                signedIn = session != null,
                contentPadding = padding,
                onWriteReview = { if (session == null) onSignIn() else showReviewSheet = true },
                onDeleteReview = vm::deleteReview,
                onOpenItem = onOpenItem,
            )
        }
    }

    if (showReviewSheet && detail != null) {
        ReviewSheet(
            existing = detail.reviews.firstOrNull { it.mine },
            saving = saving,
            onDismiss = { showReviewSheet = false },
            onSave = vm::saveReview,
        )
    }
}

@Composable
private fun ProductContent(
    detail: ItemDetail,
    signedIn: Boolean,
    contentPadding: PaddingValues,
    onWriteReview: () -> Unit,
    onDeleteReview: (Int) -> Unit,
    onOpenItem: (String) -> Unit,
) {
    val item = detail.item
    var pendingDelete by remember { mutableStateOf<Review?>(null) }

    LazyColumn(contentPadding = contentPadding) {
        item {
            Box(Modifier.padding(horizontal = 16.dp)) {
                ProductImage(
                    item.imageUrl,
                    item.itemName,
                    Modifier.fillMaxWidth().aspectRatio(4f / 3f).clipShape(),
                )
                item.flair?.let { FlairBadge(it, Modifier.align(Alignment.TopEnd).padding(12.dp)) }
            }
        }
        item {
            Column(Modifier.padding(16.dp)) {
                Text(item.itemName, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
                Text(
                    formatMoney(item.price),
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(top = 4.dp),
                )
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                    AssistChip(onClick = {}, label = { Text(item.itemCode) })
                    if (item.highYield) {
                        AssistChip(
                            onClick = {},
                            label = { Text("High yield: two-person rule") },
                            leadingIcon = { Icon(Icons.Filled.Bolt, null, Modifier.size(AssistChipDefaults.IconSize)) },
                        )
                    }
                    if (item.classified) {
                        AssistChip(
                            onClick = {},
                            label = { Text("Classified") },
                            leadingIcon = { Icon(Icons.Filled.Lock, null, Modifier.size(AssistChipDefaults.IconSize)) },
                            colors = AssistChipDefaults.assistChipColors(
                                labelColor = MaterialTheme.colorScheme.error,
                                leadingIconContentColor = MaterialTheme.colorScheme.error,
                            ),
                        )
                    }
                }
                Text(
                    if (item.classified) {
                        "One button. No confirmation dialog. No undo. The ${item.itemName} ships pre-wired to everything. Do not let the intern near it."
                    } else {
                        "Experience the ultimate destructive capability with the ${item.itemName}. Engineered for maximum impact and unparalleled performance in the field."
                    },
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 12.dp),
                )
            }
        }
        item { HorizontalDivider(Modifier.padding(vertical = 8.dp)) }
        item {
            Row(Modifier.padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Field reports (${detail.ratings.count})", style = MaterialTheme.typography.titleMedium)
                    if (detail.ratings.count > 0) {
                        RatingPips(detail.ratings.blastRadius ?: 0.0, "Blast radius")
                        RatingPips(detail.ratings.subtlety ?: 0.0, "Subtlety")
                    }
                }
                OutlinedButton(onClick = onWriteReview) {
                    Icon(Icons.Outlined.EditNote, null, Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        when {
                            !signedIn -> "Sign in to review"
                            detail.reviews.any { it.mine } -> "Edit report"
                            else -> "Write report"
                        },
                    )
                }
            }
        }
        if (detail.reviews.isEmpty()) {
            item {
                Text(
                    "No field reports yet. Be the first survivor to file one.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(16.dp),
                )
            }
        }
        items(detail.reviews, key = { it.id }) { review ->
            ReviewCard(review, onDelete = { pendingDelete = review })
        }
        if (detail.related.isNotEmpty()) {
            item {
                Text(
                    "Related assets",
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.padding(start = 16.dp, top = 24.dp, bottom = 8.dp),
                )
            }
            item {
                LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(detail.related, key = { it.itemCode }) { RelatedCard(it, onClick = { onOpenItem(it.itemCode) }) }
                }
            }
        }
        item { Spacer(Modifier.height(24.dp)) }
    }

    pendingDelete?.let { review ->
        AlertDialog(
            onDismissRequest = { pendingDelete = null },
            title = { Text("Delete field report?") },
            text = { Text(if (review.mine) "Your report will be removed." else "${review.username}'s report will be removed.") },
            confirmButton = {
                TextButton(onClick = {
                    onDeleteReview(review.id)
                    pendingDelete = null
                }) { Text("Delete") }
            },
            dismissButton = { TextButton(onClick = { pendingDelete = null }) { Text("Cancel") } },
        )
    }
}

private fun Modifier.clipShape() = this.then(Modifier.clip(RoundedCornerShape(24.dp)))

@Composable
private fun ReviewCard(review: Review, onDelete: () -> Unit) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp),
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(review.username, style = MaterialTheme.typography.titleSmall)
                if (review.verified) {
                    Icon(
                        Icons.Filled.Verified,
                        "Verified purchase",
                        Modifier.padding(start = 6.dp).size(16.dp),
                        tint = MaterialTheme.colorScheme.primary,
                    )
                }
                Spacer(Modifier.weight(1f))
                Text(formatDate(review.updatedAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (review.canDelete) {
                    IconButton(onClick = onDelete, modifier = Modifier.size(32.dp)) {
                        Icon(Icons.Filled.Delete, "Delete report", Modifier.size(18.dp))
                    }
                }
            }
            RatingPips(review.blastRadius.toDouble(), "Blast radius")
            RatingPips(review.subtlety.toDouble(), "Subtlety")
            Text(review.body, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 8.dp))
        }
    }
}

@Composable
private fun RelatedCard(item: Item, onClick: () -> Unit) {
    ElevatedCard(onClick = onClick, modifier = Modifier.width(160.dp)) {
        ProductImage(item.imageUrl, item.itemName, Modifier.fillMaxWidth().aspectRatio(1f))
        Column(Modifier.padding(12.dp)) {
            Text(item.itemName, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(formatMoney(item.price), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ReviewSheet(
    existing: Review?,
    saving: Boolean,
    onDismiss: () -> Unit,
    onSave: (Int, Int, String) -> Unit,
) {
    val sheetState = rememberBottomSheetState(SheetValue.Hidden, setOf(SheetValue.Hidden, SheetValue.Expanded))
    val scope = rememberCoroutineScope()
    var blastRadius by rememberSaveable { mutableIntStateOf(existing?.blastRadius ?: 0) }
    var subtlety by rememberSaveable { mutableIntStateOf(existing?.subtlety ?: 0) }
    var body by rememberSaveable { mutableStateOf(existing?.body ?: "") }
    val valid = blastRadius in 1..5 && subtlety in 1..5 && body.trim().length in 3..500

    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = sheetState) {
        Column(Modifier.padding(horizontal = 24.dp).padding(bottom = 24.dp).navigationBarsPadding()) {
            Text(if (existing != null) "Edit field report" else "File a field report", style = MaterialTheme.typography.titleLarge)
            RatingSelector("Blast radius", blastRadius) { blastRadius = it }
            RatingSelector("Subtlety", subtlety) { subtlety = it }
            OutlinedTextField(
                value = body,
                onValueChange = { if (it.length <= 500) body = it },
                label = { Text("Report") },
                supportingText = { Text("${body.length} / 500") },
                minLines = 3,
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                modifier = Modifier.fillMaxWidth().padding(top = 16.dp),
            )
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.End) {
                TextButton(onClick = { scope.launch { sheetState.hide() }.invokeOnCompletion { onDismiss() } }) { Text("Cancel") }
                Spacer(Modifier.width(8.dp))
                Button(onClick = { onSave(blastRadius, subtlety, body.trim()) }, enabled = valid && !saving) {
                    Text(if (saving) "Filing…" else "File report")
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RatingSelector(label: String, value: Int, onChange: (Int) -> Unit) {
    Text(label, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 16.dp, bottom = 8.dp))
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        for (n in 1..5) {
            SegmentedButton(
                selected = value == n,
                onClick = { onChange(n) },
                shape = SegmentedButtonDefaults.itemShape(index = n - 1, count = 5),
                label = { Text(n.toString()) },
            )
        }
    }
}
