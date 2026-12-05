<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CatalogItemController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DocumentTemplateController;
use App\Http\Controllers\Api\ImportController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\OfferController;
use App\Http\Controllers\Api\PdfController;
use App\Http\Controllers\Api\PublicOfferController;
use App\Http\Controllers\Api\StatisticsController;
use App\Http\Controllers\Api\TextTemplateController;
use App\Http\Controllers\Api\WorkspaceController;
use App\Http\Controllers\Api\YouTrackController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::get('/public/offers/{token}', [PublicOfferController::class, 'show']);
Route::post('/public/offers/{token}/respond', [PublicOfferController::class, 'respond']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::put('/workspace', [WorkspaceController::class, 'update']);
    Route::post('/workspace/logo', [WorkspaceController::class, 'uploadLogo']);
    Route::get('/workspace/youtrack/tickets', [YouTrackController::class, 'tickets']);
    Route::get('/workspace/members', [WorkspaceController::class, 'members']);
    Route::post('/workspace/members', [WorkspaceController::class, 'addMember']);
    Route::patch('/workspace/members/{user}', [WorkspaceController::class, 'updateMember']);
    Route::delete('/workspace/members/{user}', [WorkspaceController::class, 'removeMember']);
    Route::get('/workspaces', [WorkspaceController::class, 'index']);
    Route::post('/workspaces', [WorkspaceController::class, 'store']);
    Route::post('/workspaces/{workspace}/switch', [WorkspaceController::class, 'switch']);
    Route::get('/document-templates', [DocumentTemplateController::class, 'index']);
    Route::post('/document-templates', [DocumentTemplateController::class, 'store']);
    Route::get('/document-templates/{documentTemplate}', [DocumentTemplateController::class, 'show']);
    Route::put('/document-templates/{documentTemplate}', [DocumentTemplateController::class, 'update']);
    Route::delete('/document-templates/{documentTemplate}', [DocumentTemplateController::class, 'destroy']);
    Route::post('/document-templates/{documentTemplate}/upload', [DocumentTemplateController::class, 'upload']);

    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/statistics', [StatisticsController::class, 'index']);
    Route::post('/import/excel', [ImportController::class, 'store']);

    Route::apiResource('customers', CustomerController::class);
    Route::apiResource('catalog-items', CatalogItemController::class);
    Route::apiResource('text-templates', TextTemplateController::class);

    Route::apiResource('offers', OfferController::class);
    Route::post('/offers/{offer}/accept', [OfferController::class, 'accept']);
    Route::post('/offers/{offer}/reject', [OfferController::class, 'reject']);
    Route::post('/offers/{offer}/share', [OfferController::class, 'share']);

    Route::apiResource('invoices', InvoiceController::class);
    Route::post('/offers/{offer}/generate-invoice', [InvoiceController::class, 'generate']);
    Route::post('/invoices/{invoice}/storno', [InvoiceController::class, 'storno']);
    Route::post('/invoices/{invoice}/payments', [InvoiceController::class, 'storePayment']);
    Route::delete('/invoices/{invoice}/payments/{payment}', [InvoiceController::class, 'destroyPayment']);

    Route::get('/offers/{offer}/pdf', [PdfController::class, 'offer']);
    Route::get('/invoices/{invoice}/pdf', [PdfController::class, 'invoice']);
});
