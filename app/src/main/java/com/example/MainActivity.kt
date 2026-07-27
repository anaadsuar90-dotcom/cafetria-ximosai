package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.ui.CheckoutScreen
import com.example.ui.MenuScreen
import com.example.ui.MenuViewModel
import com.example.ui.theme.UrbanBrewTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            UrbanBrewTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    UrbanBrewApp()
                }
            }
        }
    }
}

@Composable
fun UrbanBrewApp() {
    val navController = rememberNavController()
    val viewModel: MenuViewModel = viewModel()

    NavHost(
        navController = navController,
        startDestination = "menu"
    ) {
        composable("menu") {
            MenuScreen(
                viewModel = viewModel,
                onNavigateToCheckout = {
                    navController.navigate("checkout")
                }
            )
        }
        composable("checkout") {
            CheckoutScreen(
                viewModel = viewModel,
                onBackToMenu = {
                    navController.popBackStack()
                }
            )
        }
    }
}
