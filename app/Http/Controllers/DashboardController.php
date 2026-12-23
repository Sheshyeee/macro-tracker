<?php

namespace App\Http\Controllers;

use App\Models\Meal;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $date = $request->validate(['date' => ['nullable', 'date_format:Y-m-d']])['date'] ?? null;
        $day = $date ? Carbon::parse($date) : now();
        $user = $request->user();

        $week = Meal::where('user_id', $user->id)
            ->whereBetween('eaten_at', [$day->copy()->startOfWeek(Carbon::SUNDAY), $day->copy()->endOfWeek(Carbon::SATURDAY)])
            ->orderBy('eaten_at')
            ->get()
            ->filter(fn($m) => $m->items !== []); // skip "skipped" marks

        return Inertia::render('dashboard', [
            'date' => $date,
            'meals' => $week->filter(fn($m) => $m->eaten_at->isSameDay($day))->values(),
            'weekTotals' => (object) $week
                ->groupBy(fn($m) => $m->eaten_at->toDateString())
                ->map(fn($meals) => (int) round($meals->sum(fn($m) => collect($m->items)->sum('kcal'))))
                ->all(),
            'target' => $user->daily_kcal_target,
            'macros' => (object) collect(json_decode($user->body_profile ?? '[]', true))->only(['protein', 'carbs', 'fat'])->all(),
        ]);
    }
}
