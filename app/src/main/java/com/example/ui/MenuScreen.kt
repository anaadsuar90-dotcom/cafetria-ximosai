package com.example.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.example.model.Product
import com.example.ui.theme.UrbanBackground
import com.example.ui.theme.UrbanOnPrimary
import com.example.ui.theme.UrbanOnSurface
import com.example.ui.theme.UrbanOnSurfaceVariant
import com.example.ui.theme.UrbanOutline
import com.example.ui.theme.UrbanPrimary
import com.example.ui.theme.UrbanSurface
import com.example.ui.theme.UrbanSurfaceHigh
import com.example.ui.theme.UrbanSurfaceHighest

@Composable
fun MenuScreen(
    viewModel: MenuViewModel,
    onNavigateToCheckout: () -> Unit,
    modifier: Modifier = Modifier
) {
    val quantities by viewModel.quantities.collectAsState()
    val totalAmount by viewModel.totalAmount.collectAsState()
    val totalCount by viewModel.totalItemCount.collectAsState()

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(UrbanBackground)
    ) {
        Column(
            modifier = Modifier.fillMaxSize()
        ) {
            // Top App Bar
            TopHeaderBar()

            // Product List
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .testTag("menu_product_list"),
                contentPadding = PaddingValues(
                    start = 20.dp,
                    end = 20.dp,
                    top = 12.dp,
                    bottom = if (totalCount > 0) 110.dp else 32.dp
                ),
                verticalArrangement = Arrangement.spacedBy(20.dp)
            ) {
                // Header Category Info
                item {
                    Column(modifier = Modifier.padding(bottom = 8.dp)) {
                        Text(
                            text = "Desayuno & Snacks",
                            style = MaterialTheme.typography.headlineLarge,
                            color = UrbanOnSurface,
                            fontWeight = FontWeight.Bold,
                            fontSize = 28.sp
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Recién preparados para tu energía diaria.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = UrbanOnSurfaceVariant,
                            fontSize = 15.sp
                        )
                    }
                }

                // Products
                items(viewModel.products, key = { it.id }) { product ->
                    val qty = quantities[product.id] ?: 0
                    ProductCardItem(
                        product = product,
                        quantity = qty,
                        onIncrement = { viewModel.incrementQuantity(product.id) },
                        onDecrement = { viewModel.decrementQuantity(product.id) }
                    )
                }
            }
        }

        // Persistent Bottom Bar for Cart Summary
        AnimatedVisibility(
            visible = true, // Always visible to match UI design
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier.align(Alignment.BottomCenter)
        ) {
            PersistentBottomBar(
                totalAmount = totalAmount,
                formattedTotal = viewModel.formattedTotalAmount(totalAmount),
                itemCount = totalCount,
                onVerPedidoClick = onNavigateToCheckout
            )
        }
    }
}

@Composable
private fun TopHeaderBar() {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(UrbanBackground.copy(alpha = 0.95f))
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            IconButton(
                onClick = { /* Drawer/Menu action */ },
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(UrbanSurface)
            ) {
                Icon(
                    imageVector = Icons.Default.Menu,
                    contentDescription = "Menú",
                    tint = UrbanOnSurfaceVariant
                )
            }
            Text(
                text = "Urban Brew",
                style = MaterialTheme.typography.titleLarge,
                color = UrbanPrimary,
                fontWeight = FontWeight.Black,
                fontSize = 24.sp,
                letterSpacing = (-0.5).sp
            )
        }

        IconButton(
            onClick = { /* User Profile */ },
            modifier = Modifier
                .size(40.dp)
                .clip(CircleShape)
                .background(UrbanSurface)
        ) {
            Icon(
                imageVector = Icons.Default.Person,
                contentDescription = "Perfil",
                tint = UrbanPrimary
            )
        }
    }
}

@Composable
private fun ProductCardItem(
    product: Product,
    quantity: Int,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit
) {
    val isSelected = quantity > 0
    val cardBorder = if (isSelected) {
        BorderStroke(2.dp, UrbanPrimary.copy(alpha = 0.6f))
    } else {
        BorderStroke(1.dp, UrbanOutline.copy(alpha = 0.3f))
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("product_card_${product.id}"),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = UrbanSurface),
        border = cardBorder
    ) {
        Column {
            // Product Image Header with Stock Tag
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(210.dp)
            ) {
                AsyncImage(
                    model = product.imageUrl,
                    contentDescription = product.name,
                    modifier = Modifier.fillMaxSize(),
                    contentScale = ContentScale.Crop
                )

                // Gradient overlay at bottom of image for dark transition
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(
                                    Color.Transparent,
                                    UrbanSurface.copy(alpha = 0.7f)
                                ),
                                startY = 100f
                            )
                        )
                )

                // Stock Disponible Badge
                Box(
                    modifier = Modifier
                        .padding(16.dp)
                        .clip(RoundedCornerShape(50))
                        .background(UrbanPrimary.copy(alpha = 0.2f))
                        .border(1.dp, UrbanPrimary.copy(alpha = 0.4f), RoundedCornerShape(50))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(UrbanPrimary)
                        )
                        Text(
                            text = "STOCK DISPONIBLE",
                            color = UrbanPrimary,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 0.8.sp
                        )
                    }
                }
            }

            // Product Details and Quantity Selector
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = product.name,
                    color = UrbanOnSurface,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )

                Text(
                    text = product.description,
                    color = UrbanOnSurfaceVariant,
                    fontSize = 14.sp,
                    lineHeight = 20.sp,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(4.dp))

                // Price and Quantity Selector Row
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = product.formattedPrice,
                        color = UrbanPrimary,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.ExtraBold
                    )

                    // Quantity Pill Control
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(UrbanSurfaceHigh)
                            .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(50))
                            .padding(horizontal = 4.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        // Minus Button
                        IconButton(
                            onClick = onDecrement,
                            enabled = quantity > 0,
                            modifier = Modifier
                                .size(42.dp)
                                .clip(CircleShape)
                                .background(if (quantity > 0) UrbanSurfaceHighest else UrbanSurfaceHigh)
                                .testTag("btn_minus_${product.id}"),
                            colors = IconButtonDefaults.iconButtonColors(
                                contentColor = UrbanOnSurface
                            )
                        ) {
                            Icon(
                                imageVector = Icons.Default.Remove,
                                contentDescription = "Restar",
                                modifier = Modifier.size(20.dp)
                            )
                        }

                        // Quantity Text
                        Text(
                            text = "$quantity",
                            color = UrbanOnSurface,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier
                                .padding(horizontal = 16.dp)
                                .testTag("qty_label_${product.id}")
                        )

                        // Plus Button
                        IconButton(
                            onClick = onIncrement,
                            modifier = Modifier
                                .size(42.dp)
                                .clip(CircleShape)
                                .background(UrbanPrimary)
                                .testTag("btn_plus_${product.id}"),
                            colors = IconButtonDefaults.iconButtonColors(
                                contentColor = UrbanOnPrimary
                            )
                        ) {
                            Icon(
                                imageVector = Icons.Default.Add,
                                contentDescription = "Sumar",
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun BorderStroke(width: androidx.compose.ui.unit.Dp, color: Color) =
    androidx.compose.foundation.BorderStroke(width, color)

@Composable
private fun PersistentBottomBar(
    totalAmount: Double,
    formattedTotal: String,
    itemCount: Int,
    onVerPedidoClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .navigationBarsPadding(),
        color = UrbanSurface.copy(alpha = 0.92f),
        tonalElevation = 12.dp,
        border = androidx.compose.foundation.BorderStroke(1.dp, Color.White.copy(alpha = 0.1f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Price Display
            Column {
                Text(
                    text = "TU PEDIDO",
                    color = UrbanOnSurfaceVariant,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.2.sp
                )
                Row(verticalAlignment = Alignment.Bottom) {
                    Text(
                        text = formattedTotal,
                        color = UrbanOnSurface,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.ExtraBold,
                        modifier = Modifier.testTag("bottom_bar_total")
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "€",
                        color = UrbanOnSurface,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(bottom = 2.dp)
                    )
                }
            }

            // Ver Pedido Button
            Button(
                onClick = onVerPedidoClick,
                enabled = itemCount > 0,
                colors = ButtonDefaults.buttonColors(
                    containerColor = UrbanPrimary,
                    contentColor = UrbanOnPrimary,
                    disabledContainerColor = UrbanSurfaceHigh,
                    disabledContentColor = UrbanOnSurfaceVariant
                ),
                shape = RoundedCornerShape(50),
                contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
                modifier = Modifier.testTag("btn_ver_pedido")
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = "Ver Pedido",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold
                    )

                    // Badge counter
                    Box(
                        modifier = Modifier
                            .size(26.dp)
                            .clip(CircleShape)
                            .background(if (itemCount > 0) UrbanOnPrimary else UrbanSurfaceHighest),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "$itemCount",
                            color = if (itemCount > 0) UrbanPrimary else UrbanOnSurfaceVariant,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.testTag("cart_count_badge")
                        )
                    }

                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                        contentDescription = null,
                        modifier = Modifier.size(20.dp)
                    )
                }
            }
        }
    }
}
