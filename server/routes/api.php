<?php

use App\Http\Controllers\Api\EmailVerificationController;
use App\Http\Controllers\Api\ResetPasswordController;
use Illuminate\Support\Facades\Route;

Route::get('/email/verify/{id}/{hash}', [
    EmailVerificationController::class,
    'verify'
])->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::post('/reset-password', [
    ResetPasswordController::class,
    'reset',
])->middleware('throttle:6,1');
