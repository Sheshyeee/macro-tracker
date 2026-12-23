<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class GoogleController extends Controller
{
    public function redirect()
    {
        return Socialite::driver('google')->redirect();
    }

    public function callback(Request $request)
    {
        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (Throwable $e) {
            report($e);

            return to_route('login')->with('status', 'Google sign in failed. Please try again.');
        }

        // Only trust emails that Google has verified.
        if (! ($googleUser->user['email_verified'] ?? false)) {
            return to_route('login')->with('status', 'Your Google email is not verified.');
        }

        // Find by Google ID first, so changing the email keeps the same account.
        $user = User::where('google_id', $googleUser->getId())->first()
            ?? User::firstOrNew(['email' => $googleUser->getEmail()]);

        // Don't skip two-factor authentication.
        if ($user->two_factor_confirmed_at) {
            return to_route('login')->with('status', 'Please log in with your password and 2FA code.');
        }

        // Google only vouches for its own address, not one changed in settings.
        $sameEmail = strcasecmp($user->email, $googleUser->getEmail()) === 0;

        // New or unverified account: replace the password, so someone who
        // registered with this email beforehand cannot keep access.
        if ($sameEmail && ! $user->email_verified_at) {
            $user->forceFill([
                'name' => $user->name ?? $googleUser->getName() ?? $googleUser->getEmail(),
                'password' => Str::random(32),
                'remember_token' => Str::random(60),
                'email_verified_at' => now(),
            ]);
        }

        $user->forceFill([
            'google_id' => $googleUser->getId(),
            'avatar' => $googleUser->getAvatar(),
        ])->save();

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->intended(route('dashboard'));
    }
}
