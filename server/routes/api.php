<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\AreaController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\TagsController;
use App\Http\Controllers\TasksController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('/reset-password', [AuthController::class, 'resetPassword']);

Route::get('/email/verify/{id}/{hash}', [
    AuthController::class,
    'verifyEmail'
])->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/email/resend', [AuthController::class, 'resendVerification']);
});
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/areas/count', [AreaController::class, 'count']);
    Route::apiResource('areas', AreaController::class);
});
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('projects', ProjectController::class);
});
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('tags', TagsController::class);
});
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('tasks', TasksController::class);
});
