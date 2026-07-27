package com.example.model

data class Product(
    val id: String,
    val name: String,
    val description: String,
    val price: Double,
    val imageUrl: String,
    val stockAvailable: Boolean = true
) {
    val formattedPrice: String
        get() = String.format("%.2f€", price).replace('.', ',')
}

data class CartItem(
    val product: Product,
    val quantity: Int
) {
    val subtotal: Double
        get() = product.price * quantity

    val formattedSubtotal: String
        get() = String.format("%.2f€", subtotal).replace('.', ',')
}
