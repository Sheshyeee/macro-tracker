<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $user->fill($request->validated());
        $emailChanged = $user->isDirty('email');

        if ($emailChanged) {
            $user->email_verified_at = null;
        }

        $user->save();

        if ($emailChanged && $user instanceof MustVerifyEmail) {
            $user->sendEmailVerificationNotification();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile updated.')]);

        return back();
    }

    /** Email a one-time code. Works for Google and email accounts alike. */
    public function sendDeleteCode(Request $request): RedirectResponse
    {
        $user = $request->user();
        $code = (string) random_int(100000, 999999);

        Cache::put("delete-code:{$user->id}", [
            'hash' => Hash::make($code),
            'email' => $user->email,
        ], now()->addMinutes(10));

        Mail::raw(
            "Your account deletion code is {$code}. It expires in 10 minutes. If you did not ask for this, ignore this email.",
            fn($message) => $message->to($user->email)->subject('Confirm account deletion'),
        );

        return back();
    }

    public function destroy(Request $request): RedirectResponse
    {
        $data = $request->validate(['code' => ['required', 'digits:6']]);
        $user = $request->user();
        $saved = Cache::get("delete-code:{$user->id}");

        if (! $saved || $saved['email'] !== $user->email || ! Hash::check($data['code'], $saved['hash'])) {
            throw ValidationException::withMessages(['code' => 'That code is wrong or has expired.']);
        }

        Cache::forget("delete-code:{$user->id}");
        Auth::logout();
        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
