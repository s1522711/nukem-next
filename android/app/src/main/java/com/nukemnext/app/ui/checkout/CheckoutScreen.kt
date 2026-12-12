package com.nukemnext.app.ui.checkout

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.CreditCard
import androidx.compose.material.icons.filled.CurrencyBitcoin
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.ListItem
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberBottomSheetState
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nukemnext.app.ui.appViewModel
import com.nukemnext.app.ui.cart.SummaryLine
import com.nukemnext.app.ui.components.SectionHeader
import com.nukemnext.app.ui.components.formatMoney
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CheckoutScreen(onBack: () -> Unit, onPlaced: (Int) -> Unit) {
    val vm = appViewModel { CheckoutViewModel(it.api, it.cart, it.announcements) }
    val items by vm.items.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }

    LaunchedEffect(vm) {
        vm.events.collect { event ->
            when (event) {
                is CheckoutViewModel.Event.Message -> {
                    snackbar.currentSnackbarData?.dismiss()
                    snackbar.showSnackbar(event.text)
                }
                is CheckoutViewModel.Event.Placed -> onPlaced(event.orderId)
            }
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            TopAppBar(
                title = { Text("Checkout") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } },
            )
        },
        bottomBar = {
            Surface(tonalElevation = 3.dp) {
                Row(
                    Modifier.fillMaxWidth().navigationBarsPadding().padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Total", style = MaterialTheme.typography.labelMedium)
                        Text(formatMoney(vm.total), style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary)
                    }
                    Button(
                        onClick = vm::placeOrder,
                        enabled = !vm.placing && items.isNotEmpty(),
                        contentPadding = PaddingValues(horizontal = 24.dp, vertical = 14.dp),
                    ) {
                        if (vm.placing) {
                            CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                            Spacer(Modifier.width(8.dp))
                        }
                        Text("Place order")
                    }
                }
            }
        },
    ) { padding ->
        Column(
            Modifier
                .padding(padding)
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(bottom = 24.dp),
        ) {
            SectionHeader("Recipient")
            Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Field(vm.firstName, { vm.firstName = it }, "First name", vm.fieldError("firstName"), Modifier.weight(1f), capitalize = true)
                Field(vm.lastName, { vm.lastName = it }, "Last name", vm.fieldError("lastName"), Modifier.weight(1f), capitalize = true)
            }
            Field(
                vm.email, { vm.email = it }, "Email", vm.fieldError("email"),
                Modifier.padding(horizontal = 16.dp), keyboardType = KeyboardType.Email,
            )

            SectionHeader("Drop zone")
            CountryPicker(vm.country, { vm.country = it }, vm.fieldError("country"), Modifier.padding(horizontal = 16.dp))
            Field(vm.address, { vm.address = it }, "Address", vm.fieldError("address"), Modifier.padding(horizontal = 16.dp), capitalize = true)
            Field(vm.zip, { vm.zip = it }, "ZIP / postal code", vm.fieldError("zip"), Modifier.padding(horizontal = 16.dp))

            SectionHeader("Payment")
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
                PaymentMethod.entries.forEachIndexed { index, method ->
                    SegmentedButton(
                        selected = vm.payment == method,
                        onClick = { vm.payment = method },
                        shape = SegmentedButtonDefaults.itemShape(index, PaymentMethod.entries.size),
                        icon = {
                            Icon(
                                if (method == PaymentMethod.Card) Icons.Filled.CreditCard else Icons.Filled.CurrencyBitcoin,
                                null,
                                Modifier.size(SegmentedButtonDefaults.IconSize),
                            )
                        },
                        label = { Text(if (method == PaymentMethod.Card) "Card" else "Crypto") },
                    )
                }
            }
            Spacer(Modifier.height(8.dp))
            if (vm.payment == PaymentMethod.Card) {
                Field(
                    vm.cardNumber, { v -> vm.cardNumber = v.filter { it.isDigit() || it == ' ' }.take(23) }, "Card number",
                    vm.fieldError("card"), Modifier.padding(horizontal = 16.dp), keyboardType = KeyboardType.Number,
                )
            } else {
                Field(vm.cryptoWallet, { vm.cryptoWallet = it }, "Wallet address", vm.fieldError("wallet"), Modifier.padding(horizontal = 16.dp))
                Field(vm.cryptoTx, { vm.cryptoTx = it }, "Transaction hash", vm.fieldError("tx"), Modifier.padding(horizontal = 16.dp))
            }

            SectionHeader("Coupon")
            CouponField(vm, Modifier.padding(horizontal = 16.dp))

            if (vm.needsLaunchKeys) {
                SectionHeader("Two-person rule")
                LaunchKeys(vm, Modifier.padding(horizontal = 16.dp))
            }

            SectionHeader("Summary")
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
            ) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    items.forEach { SummaryLine("${it.quantity} × ${it.itemName}", formatMoney(it.price * it.quantity)) }
                    HorizontalDivider(Modifier.padding(vertical = 4.dp))
                    SummaryLine("Subtotal", formatMoney(vm.subtotal))
                    vm.coupon?.let { c ->
                        if (c.discount > 0) SummaryLine("Coupon ${c.code}", "−" + formatMoney(c.discount))
                        c.freeItemName?.let { SummaryLine("Free ${it}", formatMoney(0.0)) }
                    }
                    SummaryLine("Logistics & shipping", formatMoney(com.nukemnext.app.data.Pricing.shipping(items)))
                    SummaryLine("Total", formatMoney(vm.total), emphasized = true)
                }
            }
        }
    }
}

@Composable
private fun Field(
    value: String,
    onChange: (String) -> Unit,
    label: String,
    error: String?,
    modifier: Modifier = Modifier,
    keyboardType: KeyboardType = KeyboardType.Text,
    capitalize: Boolean = false,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        singleLine = true,
        isError = error != null,
        supportingText = error?.let { { Text(it) } },
        keyboardOptions = KeyboardOptions(
            keyboardType = keyboardType,
            imeAction = ImeAction.Next,
            capitalization = if (capitalize) KeyboardCapitalization.Words else KeyboardCapitalization.None,
        ),
        modifier = modifier.fillMaxWidth().padding(bottom = 4.dp),
    )
}

private data class Country(val code: String, val name: String)

private val countries: List<Country> by lazy {
    Locale.getISOCountries()
        .map { Country(it, Locale.Builder().setRegion(it).build().getDisplayCountry(Locale.getDefault())) }
        .sortedBy { it.name }
}

/** A read-only field that opens a searchable list of countries in a bottom sheet. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CountryPicker(selected: String?, onSelect: (String) -> Unit, error: String?, modifier: Modifier = Modifier) {
    var open by rememberSaveable { mutableStateOf(false) }
    val selectedName = countries.firstOrNull { it.code == selected }?.name ?: ""

    // A read-only field still reports presses, so a tap anywhere on it opens the sheet
    // while screen readers keep announcing it as the "Country" field.
    val interactions = remember { MutableInteractionSource() }
    LaunchedEffect(interactions) {
        interactions.interactions.collect { if (it is PressInteraction.Release) open = true }
    }
    OutlinedTextField(
        value = selectedName,
        onValueChange = {},
        readOnly = true,
        label = { Text("Country") },
        singleLine = true,
        isError = error != null,
        supportingText = error?.let { { Text(it) } },
        trailingIcon = { Icon(Icons.Filled.ArrowDropDown, "Choose country") },
        interactionSource = interactions,
        modifier = modifier.fillMaxWidth().padding(bottom = 4.dp),
    )

    if (open) {
        val sheetState = rememberBottomSheetState(SheetValue.Hidden, setOf(SheetValue.Hidden, SheetValue.Expanded))
        var query by rememberSaveable { mutableStateOf("") }
        val matches = remember(query) {
            countries.filter { it.name.contains(query, ignoreCase = true) || it.code.equals(query, ignoreCase = true) }
        }
        ModalBottomSheet(onDismissRequest = { open = false }, sheetState = sheetState) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search countries") },
                leadingIcon = { Icon(Icons.Filled.Search, null) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
            )
            LazyColumn(Modifier.fillMaxWidth().heightIn(max = 480.dp)) {
                items(matches, key = { it.code }) { country ->
                    val banned = country.code in BANNED_COUNTRIES
                    ListItem(
                        onClick = {
                            onSelect(country.code)
                            open = false
                        },
                        trailingContent = {
                            Text(
                                if (banned) "Banned" else country.code,
                                style = MaterialTheme.typography.labelMedium,
                                color = if (banned) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        },
                    ) { Text(country.name) }
                }
            }
        }
    }
}

@Composable
private fun CouponField(vm: CheckoutViewModel, modifier: Modifier = Modifier) {
    val applied = vm.coupon
    if (applied != null) {
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer),
            modifier = modifier.fillMaxWidth(),
        ) {
            Row(Modifier.padding(start = 16.dp, top = 4.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.LocalOffer, null)
                Column(Modifier.weight(1f).padding(start = 12.dp)) {
                    Text(applied.code, style = MaterialTheme.typography.titleSmall)
                    Text(applied.label, style = MaterialTheme.typography.bodySmall)
                }
                IconButton(onClick = vm::removeCoupon) { Icon(Icons.Filled.Close, "Remove coupon") }
            }
        }
        return
    }
    Row(modifier, verticalAlignment = Alignment.Top) {
        OutlinedTextField(
            value = vm.couponInput,
            onValueChange = { vm.couponInput = it.uppercase() },
            label = { Text("Coupon code") },
            singleLine = true,
            isError = vm.couponError != null,
            supportingText = vm.couponError?.let { { Text(it) } },
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters, imeAction = ImeAction.Done),
            keyboardActions = KeyboardActions(onDone = { vm.applyCoupon() }),
            modifier = Modifier.weight(1f),
        )
        TextButton(
            onClick = vm::applyCoupon,
            enabled = vm.couponInput.isNotBlank() && !vm.checkingCoupon,
            modifier = Modifier.padding(start = 8.dp, top = 8.dp),
        ) { Text("Apply") }
    }
}

/**
 * High-yield orders need two keys turned within a second of each other: one thumb on each,
 * or two quick taps.
 */
@Composable
private fun LaunchKeys(vm: CheckoutViewModel, modifier: Modifier = Modifier) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer),
        modifier = modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(
                if (vm.keysArmed) "Both keys turned. Order armed." else "This order contains a high-yield asset. Turn both keys within one second: one thumb on each.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onErrorContainer,
            )
            Row(Modifier.fillMaxWidth().padding(top = 16.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
                LaunchKey("Key A", vm.keyA != null, vm.keysArmed, onTurn = { vm.turnKey('A', it) })
                LaunchKey("Key B", vm.keyB != null, vm.keysArmed, onTurn = { vm.turnKey('B', it) })
            }
        }
    }
}

@Composable
private fun LaunchKey(label: String, turned: Boolean, armed: Boolean, onTurn: (Long) -> Unit) {
    val haptics = LocalHapticFeedback.current
    val color by animateColorAsState(
        when {
            armed -> MaterialTheme.colorScheme.primary
            turned -> MaterialTheme.colorScheme.tertiary
            else -> MaterialTheme.colorScheme.surface
        },
        label = "key",
    )
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(
            shape = CircleShape,
            color = color,
            tonalElevation = 2.dp,
            shadowElevation = if (turned) 0.dp else 4.dp,
            modifier = Modifier
                .size(96.dp)
                .pointerInput(armed) {
                    if (armed) return@pointerInput
                    // Counts on touch-down, so two thumbs landing together arm the order.
                    detectTapGestures(onPress = {
                        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                        onTurn(System.currentTimeMillis())
                    })
                },
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    if (armed) Icons.Filled.CheckCircle else Icons.Filled.Key,
                    contentDescription = label,
                    modifier = Modifier.size(40.dp),
                )
            }
        }
        Text(label, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp))
    }
}
