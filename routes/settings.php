<?php

use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Controllers\Teams\TeamController;
use App\Http\Controllers\Teams\TeamInvitationController;
use App\Http\Controllers\Teams\TeamMemberController;
use App\Http\Middleware\EnsureTeamMembership;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::redirect('settings', '/settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('settings/security', [SecurityController::class, 'edit'])
        ->middleware(RequirePassword::class)
        ->name('security.edit');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

    Route::get('settings/appearance', [\App\Http\Controllers\Settings\AppearanceController::class, 'edit'])->name('appearance.edit');
    Route::post('settings/appearance/logo', [\App\Http\Controllers\Settings\AppearanceController::class, 'update'])->name('appearance.logo.update');
    Route::post('settings/appearance/storefront', [\App\Http\Controllers\Settings\AppearanceController::class, 'updateStorefront'])->name('appearance.storefront.update');
    Route::post('settings/appearance/theme', [\App\Http\Controllers\Settings\AppearanceController::class, 'updateTheme'])->name('appearance.theme.update');
    Route::post('settings/appearance/seo', [\App\Http\Controllers\Settings\AppearanceController::class, 'updateSeo'])->name('appearance.seo.update');
    Route::post('settings/appearance/tracking', [\App\Http\Controllers\Settings\AppearanceController::class, 'updateTracking'])->name('appearance.tracking.update');
    Route::post('settings/appearance/shipping', [\App\Http\Controllers\Settings\AppearanceController::class, 'updateShipping'])->name('appearance.shipping.update');

    // Teams disabled for single-store setup; redirect any direct visits to profile
    Route::redirect('settings/teams', '/settings/profile')->name('teams.index');
    Route::post('settings/teams', [TeamController::class, 'store'])->name('teams.store');

    Route::middleware(EnsureTeamMembership::class)->group(function () {
        Route::get('settings/teams/{team}', [TeamController::class, 'edit'])->name('teams.edit');
        Route::patch('settings/teams/{team}', [TeamController::class, 'update'])->name('teams.update');
        Route::delete('settings/teams/{team}', [TeamController::class, 'destroy'])->name('teams.destroy');
        Route::post('settings/teams/{team}/switch', [TeamController::class, 'switch'])->name('teams.switch');
        Route::delete('settings/teams/{team}/leave', [TeamController::class, 'leave'])->name('teams.leave');

        Route::patch('settings/teams/{team}/members/{user}', [TeamMemberController::class, 'update'])->name('teams.members.update');
        Route::delete('settings/teams/{team}/members/{user}', [TeamMemberController::class, 'destroy'])->name('teams.members.destroy');

        Route::post('settings/teams/{team}/invitations', [TeamInvitationController::class, 'store'])->name('teams.invitations.store');
        Route::delete('settings/teams/{team}/invitations/{invitation}', [TeamInvitationController::class, 'destroy'])->name('teams.invitations.destroy');
    });
});

Route::get('.well-known/passkey-endpoints', function () {
    return response()->json([
        'enroll' => route('security.edit'),
        'manage' => route('security.edit'),
    ]);
})->name('well-known.passkeys');
