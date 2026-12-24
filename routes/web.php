<?php

use App\Http\Controllers\Auth\GoogleController;
use App\Http\Controllers\DiaryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ScannerController;
use App\Http\Controllers\TargetController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FoodController;
use App\Http\Controllers\OnboardingController;
use App\Http\Middleware\EnsureOnboarded;

Route::inertia('/', 'welcome')->name('home');

Route::middleware('guest')->controller(GoogleController::class)->group(function () {
    Route::get('auth/google/redirect', 'redirect')->name('google.redirect');
    Route::get('auth/google/callback', 'callback')->name('google.callback');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])
        ->middleware(EnsureOnboarded::class)
        ->name('dashboard');

    Route::get('onboarding', [OnboardingController::class, 'show'])->name('onboarding');
    Route::post('onboarding/skip', [OnboardingController::class, 'skip']);

    Route::get('scanner', [ScannerController::class, 'index'])->name('scanner');

    Route::middleware('throttle:20,1')->group(function () {
        Route::post('scanner/identify', [ScannerController::class, 'identify']);
        Route::post('scanner/nutrition', [ScannerController::class, 'nutrition']);
    });

    Route::get('diary', [DiaryController::class, 'index'])->name('diary');
    Route::post('diary', [DiaryController::class, 'store']);
    Route::delete('diary/{meal}', [DiaryController::class, 'destroy']);
    Route::post('diary/skip', [DiaryController::class, 'skip']);
    Route::put('diary/{meal}', [DiaryController::class, 'update']);

    Route::get('settings/body', [TargetController::class, 'edit']);
    Route::put('settings/body', [TargetController::class, 'update']);
    Route::post('settings/body/weight', [TargetController::class, 'weight']);

    Route::inertia('foods', 'add-food');
    Route::post('foods/lookup', [FoodController::class, 'lookup'])->middleware('throttle:20,1');

    Route::delete('settings/body/weight/{date}', [TargetController::class, 'deleteWeight'])
        ->where('date', '\d{4}-\d{2}-\d{2}');
});

require __DIR__ . '/settings.php';
