package com.example.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ProductCatalog
import com.example.model.CartItem
import com.example.model.Product
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

class MenuViewModel : ViewModel() {

    val products: List<Product> = ProductCatalog.initialProducts

    // Map of productId -> quantity
    private val _quantities = MutableStateFlow<Map<String, Int>>(emptyMap())
    val quantities: StateFlow<Map<String, Int>> = _quantities.asStateFlow()

    fun getQuantity(productId: String): Int {
        return _quantities.value[productId] ?: 0
    }

    fun incrementQuantity(productId: String) {
        val currentMap = _quantities.value.toMutableMap()
        val currentQty = currentMap[productId] ?: 0
        currentMap[productId] = currentQty + 1
        _quantities.value = currentMap
    }

    fun decrementQuantity(productId: String) {
        val currentMap = _quantities.value.toMutableMap()
        val currentQty = currentMap[productId] ?: 0
        if (currentQty > 1) {
            currentMap[productId] = currentQty - 1
        } else {
            currentMap.remove(productId)
        }
        _quantities.value = currentMap
    }

    fun clearCart() {
        _quantities.value = emptyMap()
    }

    val cartItems: StateFlow<List<CartItem>> = _quantities.map { map ->
        products.mapNotNull { product ->
            val qty = map[product.id] ?: 0
            if (qty > 0) CartItem(product, qty) else null
        }
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = emptyList()
    )

    val totalAmount: StateFlow<Double> = _quantities.map { map ->
        products.sumOf { product ->
            val qty = map[product.id] ?: 0
            product.price * qty
        }
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = 0.0
    )

    val totalItemCount: StateFlow<Int> = _quantities.map { map ->
        map.values.sum()
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = 0
    )

    fun formattedTotalAmount(amount: Double): String {
        return String.format("%.2f", amount).replace('.', ',')
    }

    fun buildOrderSummaryText(items: List<CartItem>, total: Double): String {
        val sb = StringBuilder()
        sb.append("☕ Pedido en Urban Brew:\n\n")
        items.forEach { item ->
            sb.append("• ${item.quantity}x ${item.product.name} (${item.formattedSubtotal})\n")
        }
        sb.append("\nTotal: ${String.format("%.2f€", total).replace('.', ',')}")
        return sb.toString()
    }
}

