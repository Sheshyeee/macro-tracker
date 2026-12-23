<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureOnboarded
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();

        // Only brand new users: nothing filled in and nothing skipped
        if ($user->body_profile === null && $user->daily_kcal_target === null) {
            return to_route('onboarding');
        }

        return $next($request);
    }
}
