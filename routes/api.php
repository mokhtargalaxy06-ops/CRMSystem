<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DealController;
use App\Http\Controllers\Api\EmailController;
use App\Http\Controllers\Api\LeadController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:auth')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

Route::get('/emails/{event}/opened', [EmailController::class, 'opened'])->name('emails.opened');

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard', DashboardController::class);

    Route::apiResource('leads', LeadController::class);
    Route::post('/leads/import', [LeadController::class, 'import']);
    Route::apiResource('contacts', ContactController::class);
    Route::apiResource('deals', DealController::class)->except(['show']);
    Route::patch('/deals/{deal}/move', [DealController::class, 'move']);
    Route::post('/emails/send', [EmailController::class, 'send']);
});
