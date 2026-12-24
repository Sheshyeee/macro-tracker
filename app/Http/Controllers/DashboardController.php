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
        $start = $day->copy()->startOfWeek(Carbon::SUNDAY);

        // Last week + this week
        $records = Meal::where('user_id', $user->id)
            ->whereBetween('eaten_at', [$start->copy()->subWeek(), $start->copy()->addDays(6)->endOfDay()])
            ->orderBy('eaten_at')
            ->get();

        // Keyed by date; the page picks which week each date belongs to
        $totals = (object) $records
            ->groupBy(fn($m) => $m->eaten_at->toDateString())
            ->map(fn($meals) => (int) round($meals->sum(fn($m) => collect($m->items)->sum('kcal'))))
            ->all();

        return Inertia::render('dashboard', [
            'date' => $date,
            // Includes skipped meals (empty items) so the page can show "Skip"
            'meals' => $records->filter(fn($m) => $m->eaten_at->isSameDay($day))->values(),
            'weekTotals' => $totals,
            'previousTotals' => $totals,
            'target' => $user->daily_kcal_target,
            'macros' => (object) collect(json_decode($user->body_profile ?? '[]', true))->only(['protein', 'carbs', 'fat'])->all(),
        ]);
    }
}
