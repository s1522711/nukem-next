package com.nukemnext.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.LocalShipping
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material.icons.outlined.Storefront
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Badge
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.TextButton
import androidx.compose.ui.unit.dp
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.nukemnext.app.NukemApplication
import com.nukemnext.app.ui.account.AccountScreen
import com.nukemnext.app.ui.account.SignInScreen
import com.nukemnext.app.ui.cart.CartScreen
import com.nukemnext.app.ui.checkout.CheckoutScreen
import com.nukemnext.app.ui.orders.OrderScreen
import com.nukemnext.app.ui.orders.OrdersScreen
import com.nukemnext.app.ui.product.ProductScreen
import com.nukemnext.app.ui.shop.ShopScreen
import kotlinx.serialization.Serializable
import kotlin.reflect.KClass

@Serializable data object ShopRoute
@Serializable data class ProductRoute(val itemCode: String)
@Serializable data object CartRoute
@Serializable data object CheckoutRoute
@Serializable data object OrdersRoute
@Serializable data class OrderRoute(val id: Int, val justPlaced: Boolean = false)
@Serializable data object AccountRoute
@Serializable data object SignInRoute

private data class Tab(
    val route: Any,
    val routeClass: KClass<*>,
    val label: String,
    val selectedIcon: ImageVector,
    val icon: ImageVector,
)

private val tabs = listOf(
    Tab(ShopRoute, ShopRoute::class, "Shop", Icons.Filled.Storefront, Icons.Outlined.Storefront),
    Tab(CartRoute, CartRoute::class, "Cart", Icons.Filled.ShoppingCart, Icons.Outlined.ShoppingCart),
    Tab(OrdersRoute, OrdersRoute::class, "Orders", Icons.Filled.LocalShipping, Icons.Outlined.LocalShipping),
    Tab(AccountRoute, AccountRoute::class, "Account", Icons.Filled.AccountCircle, Icons.Outlined.AccountCircle),
)

@Composable
fun NukemApp() {
    val app = LocalContext.current.applicationContext as NukemApplication
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val destination = backStackEntry?.destination
    val cartItems by app.cart.items.collectAsStateWithLifecycle()
    val cartCount = cartItems.sumOf { it.quantity }

    val onTopLevel = tabs.any { tab -> destination?.hierarchy?.any { it.hasRoute(tab.routeClass) } == true }

    Scaffold(
        // Each screen has its own Scaffold that pads for the status bar and keyboard. This outer one
        // only makes room for the navigation bar; giving it the window insets too would mark the
        // status bar as already handled, and the screens' top app bars would slide under it.
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        bottomBar = {
            AnimatedVisibility(
                visible = onTopLevel,
                enter = slideInVertically { it },
                exit = slideOutVertically { it },
            ) {
                NavigationBar {
                    tabs.forEach { tab ->
                        val selected = destination?.hierarchy?.any { it.hasRoute(tab.routeClass) } == true
                        NavigationBarItem(
                            selected = selected,
                            onClick = {
                                navController.navigate(tab.route) {
                                    popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = {
                                BadgedBox(badge = {
                                    if (tab.route == CartRoute && cartCount > 0) Badge { Text(cartCount.toString()) }
                                }) {
                                    Icon(if (selected) tab.selectedIcon else tab.icon, contentDescription = null)
                                }
                            },
                            label = { Text(tab.label) },
                        )
                    }
                }
            }
        },
    ) { padding ->
        NavHost(
            navController = navController,
            startDestination = ShopRoute,
            // Only the navigation bar's height (which already includes the gesture bar) is consumed.
            modifier = Modifier.padding(padding).consumeWindowInsets(padding),
        ) {
            composable<ShopRoute> {
                ShopScreen(onOpenItem = { navController.navigate(ProductRoute(it)) })
            }
            composable<ProductRoute> { entry ->
                ProductScreen(
                    itemCode = entry.toRoute<ProductRoute>().itemCode,
                    onBack = { navController.popBackStack() },
                    onOpenItem = { navController.navigate(ProductRoute(it)) },
                    onOpenCart = { navController.navigate(CartRoute) { launchSingleTop = true } },
                    onSignIn = { navController.navigate(SignInRoute) },
                )
            }
            composable<CartRoute> {
                CartScreen(
                    onOpenItem = { navController.navigate(ProductRoute(it)) },
                    onCheckout = {
                        navController.navigate(if (app.session.session.value == null) SignInRoute else CheckoutRoute)
                    },
                    onBrowse = {
                        navController.navigate(ShopRoute) {
                            popUpTo(navController.graph.findStartDestination().id)
                            launchSingleTop = true
                        }
                    },
                )
            }
            composable<CheckoutRoute> {
                CheckoutScreen(
                    onBack = { navController.popBackStack() },
                    onPlaced = { orderId ->
                        navController.navigate(OrderRoute(orderId, justPlaced = true)) {
                            popUpTo(CartRoute)
                        }
                    },
                )
            }
            composable<OrdersRoute> {
                OrdersScreen(
                    onOpenOrder = { navController.navigate(OrderRoute(it)) },
                    onSignIn = { navController.navigate(SignInRoute) },
                )
            }
            composable<OrderRoute> { entry ->
                val route = entry.toRoute<OrderRoute>()
                OrderScreen(orderId = route.id, justPlaced = route.justPlaced, onBack = { navController.popBackStack() })
            }
            composable<AccountRoute> {
                AccountScreen(onSignIn = { navController.navigate(SignInRoute) })
            }
            composable<SignInRoute> {
                SignInScreen(onBack = { navController.popBackStack() }, onSignedIn = { navController.popBackStack() })
            }
        }
    }

    val unlocked by app.announcements.collectAsStateWithLifecycle()
    if (unlocked.isNotEmpty()) {
        AlertDialog(
            onDismissRequest = { app.announcements.value = emptyList() },
            icon = { Icon(Icons.Filled.EmojiEvents, null) },
            title = { Text(if (unlocked.size == 1) "Commendation unlocked" else "${unlocked.size} commendations unlocked") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    unlocked.forEach {
                        Column {
                            Text(it.name, style = MaterialTheme.typography.titleSmall)
                            Text(it.description, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { app.announcements.value = emptyList() }) { Text("Dismissed") } },
        )
    }
}
