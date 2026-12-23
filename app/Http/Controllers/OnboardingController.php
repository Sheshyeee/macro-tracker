<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class OnboardingController extends Controller
{
    public function show(Request $request)
    {
        return Inertia::render('onboarding', [
            'target' => $request->user()->daily_kcal_target,
            'profile' => (object) $this->profile($request),
        ]);
    }

    // Remember the skip, so the user is not asked again
    public function skip(Request $request)
    {
        $profile = array_merge($this->profile($request), ['skipped' => true]);

        $request->user()->forceFill(['body_profile' => json_encode($profile)])->save();

        return to_route('dashboard');
    }

    private function profile(Request $request): array
    {
        return json_decode($request->user()->body_profile ?? '[]', true) ?: [];
    }
}
