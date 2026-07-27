package com.example.ui

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.example.model.CartItem
import com.example.ui.theme.UrbanBackground
import com.example.ui.theme.UrbanOnPrimary
import com.example.ui.theme.UrbanOnSurface
import com.example.ui.theme.UrbanOnSurfaceVariant
import com.example.ui.theme.UrbanOutline
import com.example.ui.theme.UrbanPrimary
import com.example.ui.theme.UrbanSurface
import com.example.ui.theme.UrbanSurfaceHigh
import com.example.ui.theme.UrbanSurfaceHighest
import com.example.ui.theme.WhatsAppGreen

@Composable
fun CheckoutScreen(
    viewModel: MenuViewModel,
    onBackToMenu: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val cartItems by viewModel.cartItems.collectAsState()
    val totalAmount by viewModel.totalAmount.collectAsState()

    val formattedTotal = viewModel.formattedTotalAmount(totalAmount)

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(UrbanBackground)
    ) {
        Column(
            modifier = Modifier.fillMaxSize()
        ) {
            // Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onBackToMenu,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(UrbanSurface)
                        .testTag("btn_back")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = "Volver al menú",
                        tint = UrbanOnSurface
                    )
                }

                Spacer(modifier = Modifier.width(16.dp))

                Text(
                    text = "Resumen del Pedido",
                    style = MaterialTheme.typography.titleLarge,
                    color = UrbanOnSurface,
                    fontWeight = FontWeight.Bold,
                    fontSize = 22.sp
                )
            }

            if (cartItems.isEmpty()) {
                // Empty Cart View
                EmptyCartView(onBackToMenu = onBackToMenu)
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 20.dp),
                    contentPadding = PaddingValues(top = 12.dp, bottom = 220.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    item {
                        Text(
                            text = "Tus productos seleccionados:",
                            color = UrbanOnSurfaceVariant,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Medium
                        )
                    }

                    // Cart Items
                    items(cartItems, key = { it.product.id }) { cartItem ->
                        CheckoutItemRow(
                            cartItem = cartItem,
                            onIncrement = { viewModel.incrementQuantity(cartItem.product.id) },
                            onDecrement = { viewModel.decrementQuantity(cartItem.product.id) }
                        )
                    }

                    // Total Calculation Card
                    item {
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 12.dp),
                            shape = RoundedCornerShape(20.dp),
                            colors = CardDefaults.cardColors(containerColor = UrbanSurface),
                            border = androidx.compose.foundation.BorderStroke(1.dp, UrbanOutline.copy(alpha = 0.3f))
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(20.dp),
                                verticalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Text(
                                    text = "Desglose",
                                    color = UrbanOnSurface,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold
                                )

                                HorizontalDivider(color = UrbanOutline.copy(alpha = 0.2f))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Subtotal", color = UrbanOnSurfaceVariant, fontSize = 15.sp)
                                    Text("$formattedTotal €", color = UrbanOnSurface, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                                }

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Impuestos (IVA incl.)", color = UrbanOnSurfaceVariant, fontSize = 15.sp)
                                    Text("Incluido", color = UrbanPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                                }

                                HorizontalDivider(color = UrbanOutline.copy(alpha = 0.2f))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "Total Final",
                                        color = UrbanOnSurface,
                                        fontSize = 18.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(
                                        text = "$formattedTotal €",
                                        color = UrbanPrimary,
                                        fontSize = 24.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        modifier = Modifier.testTag("checkout_final_total")
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Bottom Action Buttons Area
        if (cartItems.isNotEmpty()) {
            Surface(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .navigationBarsPadding(),
                color = UrbanSurface.copy(alpha = 0.95f),
                tonalElevation = 16.dp,
                border = androidx.compose.foundation.BorderStroke(1.dp, Color.White.copy(alpha = 0.1f))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Action 1: Compartir con amigos
                    OutlinedButton(
                        onClick = {
                            shareOrderWithFriends(context, viewModel, cartItems, totalAmount)
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp)
                            .testTag("btn_share_order"),
                        shape = RoundedCornerShape(50),
                        border = androidx.compose.foundation.BorderStroke(1.5.dp, UrbanPrimary),
                        colors = ButtonDefaults.outlinedButtonColors(
                            contentColor = UrbanPrimary
                        )
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(
                                imageVector = Icons.Default.Share,
                                contentDescription = null,
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = "Compartir pedido con amigos",
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    // Action 2: Enviar pedido a Cocina / WhatsApp
                    Button(
                        onClick = {
                            sendOrderToWhatsApp(context, viewModel, cartItems, totalAmount)
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(56.dp)
                            .testTag("btn_send_whatsapp"),
                        shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = WhatsAppGreen,
                            contentColor = UrbanOnPrimary
                        )
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "Enviar pedido a Cocina / WhatsApp",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CheckoutItemRow(
    cartItem: CartItem,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("checkout_item_${cartItem.product.id}"),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = UrbanSurface),
        border = androidx.compose.foundation.BorderStroke(1.dp, UrbanOutline.copy(alpha = 0.2f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Item Image Thumbnail
            AsyncImage(
                model = cartItem.product.imageUrl,
                contentDescription = cartItem.product.name,
                modifier = Modifier
                    .size(72.dp)
                    .clip(RoundedCornerShape(14.dp)),
                contentScale = ContentScale.Crop
            )

            Spacer(modifier = Modifier.width(14.dp))

            // Item Details
            Column(
                modifier = Modifier.weight(1f)
            ) {
                Text(
                    text = cartItem.product.name,
                    color = UrbanOnSurface,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "${cartItem.product.formattedPrice} / unidad",
                    color = UrbanOnSurfaceVariant,
                    fontSize = 13.sp
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Subtotal: ${cartItem.formattedSubtotal}",
                    color = UrbanPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold
                )
            }

            // Quantity Control Buttons
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(UrbanSurfaceHigh)
                    .padding(horizontal = 4.dp, vertical = 2.dp)
            ) {
                IconButton(
                    onClick = onDecrement,
                    modifier = Modifier.size(36.dp)
                ) {
                    Icon(
                        imageVector = if (cartItem.quantity == 1) Icons.Default.DeleteOutline else Icons.Default.Remove,
                        contentDescription = "Restar",
                        tint = if (cartItem.quantity == 1) MaterialTheme.colorScheme.error else UrbanOnSurface,
                        modifier = Modifier.size(18.dp)
                    )
                }

                Text(
                    text = "${cartItem.quantity}",
                    color = UrbanOnSurface,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 8.dp)
                )

                IconButton(
                    onClick = onIncrement,
                    modifier = Modifier.size(36.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Add,
                        contentDescription = "Sumar",
                        tint = UrbanPrimary,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun EmptyCartView(onBackToMenu: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(32.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(90.dp)
                    .clip(CircleShape)
                    .background(UrbanSurface),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Default.ShoppingBag,
                    contentDescription = null,
                    tint = UrbanOnSurfaceVariant,
                    modifier = Modifier.size(44.dp)
                )
            }

            Text(
                text = "Tu carrito está vacío",
                color = UrbanOnSurface,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold
            )

            Text(
                text = "Añade deliciosos desayunos, bocadillos o cafés desde nuestro menú.",
                color = UrbanOnSurfaceVariant,
                fontSize = 14.sp,
                textAlign = TextAlign.Center
            )

            Spacer(modifier = Modifier.height(8.dp))

            Button(
                onClick = onBackToMenu,
                colors = ButtonDefaults.buttonColors(
                    containerColor = UrbanPrimary,
                    contentColor = UrbanOnPrimary
                ),
                shape = RoundedCornerShape(50),
                modifier = Modifier.testTag("btn_empty_back_to_menu")
            ) {
                Text(text = "Explorar Menú", fontWeight = FontWeight.Bold)
            }
        }
    }
}

private fun shareOrderWithFriends(
    context: Context,
    viewModel: MenuViewModel,
    cartItems: List<CartItem>,
    totalAmount: Double
) {
    val summaryText = viewModel.buildOrderSummaryText(cartItems, totalAmount)
    val sendIntent = Intent().apply {
        action = Intent.ACTION_SEND
        putExtra(Intent.EXTRA_TEXT, summaryText)
        type = "text/plain"
    }
    val shareIntent = Intent.createChooser(sendIntent, "Compartir pedido con amigos")
    try {
        context.startActivity(shareIntent)
    } catch (e: Exception) {
        Toast.makeText(context, "No se pudo abrir el menú de compartir", Toast.LENGTH_SHORT).show()
    }
}

private fun sendOrderToWhatsApp(
    context: Context,
    viewModel: MenuViewModel,
    cartItems: List<CartItem>,
    totalAmount: Double
) {
    val itemsSummary = cartItems.joinToString(", ") { "${it.quantity}x ${it.product.name}" }
    val totalFormatted = viewModel.formattedTotalAmount(totalAmount)
    val rawMessage = "Pedido: $itemsSummary. Total: $totalFormatted€"

    val phoneNumber = "34660853782"
    val encodedMessage = Uri.encode(rawMessage)
    val url = "https://wa.me/$phoneNumber?text=$encodedMessage"

    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
    try {
        context.startActivity(intent)
    } catch (e: Exception) {
        Toast.makeText(context, "No se pudo abrir WhatsApp", Toast.LENGTH_SHORT).show()
    }
}
