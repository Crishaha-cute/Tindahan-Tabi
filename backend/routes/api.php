<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ChatbotController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReportsController;
use App\Http\Controllers\TransactionController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register'])->name('register');
Route::post('/login', [AuthController::class, 'login'])->name('login');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->name('password.email');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->name('password.update');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::apiResource('customers', CustomerController::class)->only(['index', 'store', 'show', 'update', 'destroy']);
    Route::patch('/customers/{customer}/archive', [CustomerController::class, 'archive']);
    Route::apiResource('transactions', TransactionController::class)->only(['index', 'show', 'store']);
    Route::post('/products/image', [ProductController::class, 'uploadImage']);
    Route::apiResource('products', ProductController::class)->only(['index', 'store', 'show', 'update', 'destroy']);
    Route::get('/dashboard', DashboardController::class);
    Route::post('/chatbot', ChatbotController::class);

    // Reports routes
    Route::get('/reports/aging', [ReportsController::class, 'aging']);
    Route::get('/reports/collections', [ReportsController::class, 'collections']);
    Route::get('/reports/product-sales', [ReportsController::class, 'productSales']);
    Route::get('/reports/profit-loss', [ReportsController::class, 'profitLoss']);

    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::patch('/account/profile', [AuthController::class, 'updateProfile']);
    Route::patch('/account/password', [AuthController::class, 'changePassword']);
});
