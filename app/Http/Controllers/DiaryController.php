<?php

namespace App\Http\Controllers;

use App\Models\Meal;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;

class DiaryController extends Controller
{
    public function index(Request $request)
    {
        $date = $request->validate(['date' => ['nullable', 'date_format:Y-m-d']])['date'] ?? null;
        $day = $date ? Carbon::parse($date) : now();
        $week = Meal::where('user_id', $request->user()->id)
            ->whereBetween('eaten_at', [$day->copy()->startOfWeek(Carbon::SUNDAY), $day->copy()->endOfWeek(Carbon::SATURDAY)])
            ->orderBy('eaten_at')
            ->get();

        return Inertia::render('diary', [
            'date' => $date,
            'meals' => $week->filter(fn($m) => $m->eaten_at->isSameDay($day))->values(),
            'loggedDays' => $week->map(fn($m) => $m->eaten_at->toDateString())->unique()->values(),
            'target' => $request->user()->daily_kcal_target,
            'macros' => (object) collect(json_decode($request->user()->body_profile ?? '[]', true))->only(['protein', 'carbs', 'fat'])->all(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:Breakfast,Lunch,Snacks,Dinner'],
            'eaten_at' => ['required', 'date_format:Y-m-d H:i:s'],
            'thumbnail' => ['nullable', 'string', 'starts_with:data:image/jpeg;base64,', 'max:60000'],
            'items' => ['required', 'array', 'max:30'],
            'items.*.name' => ['required', 'string', 'max:60'],
            'items.*.grams' => ['required', 'numeric', 'between:0,5000'],
            'items.*.kcal' => ['required', 'numeric', 'between:0,20000'],
            'items.*.protein' => ['required', 'numeric', 'between:0,2000'],
            'items.*.carbs' => ['required', 'numeric', 'between:0,2000'],
            'items.*.fat' => ['required', 'numeric', 'between:0,2000'],
        ]);

        // A logged meal replaces an earlier "skipped" mark
        Meal::where('user_id', $request->user()->id)
            ->where('type', $data['type'])
            ->whereDate('eaten_at', substr($data['eaten_at'], 0, 10))
            ->get()
            ->filter(fn($m) => $m->items === [])
            ->each->delete();

        Meal::create([...$data, 'user_id' => $request->user()->id]);

        return to_route('diary', ['date' => substr($data['eaten_at'], 0, 10)]);
    }

    // A skipped meal is stored as a meal with no items
    public function skip(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:Breakfast,Lunch,Snacks,Dinner'],
            'date' => ['required', 'date_format:Y-m-d'],
        ]);

        $exists = Meal::where('user_id', $request->user()->id)
            ->where('type', $data['type'])
            ->whereDate('eaten_at', $data['date'])
            ->exists();

        if (! $exists) {
            Meal::create([
                'user_id' => $request->user()->id,
                'type' => $data['type'],
                'eaten_at' => $data['date'] . ' 00:00:00',
                'items' => [],
            ]);
        }

        return back();
    }

    public function update(Request $request, Meal $meal)
    {
        abort_unless($meal->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'type' => ['required', 'in:Breakfast,Lunch,Snacks,Dinner'],
            'items' => ['required', 'array', 'max:30'],
            'items.*.name' => ['required', 'string', 'max:60'],
            'items.*.grams' => ['required', 'numeric', 'between:0,5000'],
            'items.*.kcal' => ['required', 'numeric', 'between:0,20000'],
            'items.*.protein' => ['required', 'numeric', 'between:0,2000'],
            'items.*.carbs' => ['required', 'numeric', 'between:0,2000'],
            'items.*.fat' => ['required', 'numeric', 'between:0,2000'],
        ]);

        // Moving a meal into a "skipped" slot removes the skipped mark
        Meal::where('user_id', $meal->user_id)
            ->where('type', $data['type'])
            ->whereDate('eaten_at', $meal->eaten_at->toDateString())
            ->whereKeyNot($meal->id)
            ->get()
            ->filter(fn($m) => $m->items === [])
            ->each->delete();

        $meal->update($data);

        return back();
    }

    public function destroy(Request $request, Meal $meal)
    {
        abort_unless($meal->user_id === $request->user()->id, 403);
        $meal->delete();

        return back();
    }
}
