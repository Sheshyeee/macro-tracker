<?php

namespace App\Http\Controllers;

use App\Support\NutritionCalculator;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class TargetController extends Controller
{
    public function edit(Request $request)
    {
        return Inertia::render('nutrition-settings', [
            'target' => $request->user()->daily_kcal_target,
            'profile' => (object) $this->profile($request),
        ]);
    }

    public function update(Request $request)
    {
        // These questions have defaults, so a missing answer never blocks saving
        $saved = $this->profile($request);
        $styles = NutritionCalculator::STYLES[$request->string('goal')->toString()] ?? [];
        $request->mergeIfMissing([
            'goal_style' => in_array($saved['goal_style'] ?? null, $styles, true) ? $saved['goal_style'] : ($styles[0] ?? null),
            'experience' => $saved['experience'] ?? 'beginner',
            'diet' => $saved['diet'] ?? 'balanced',
            'meals' => $saved['meals'] ?? 3,
            'plant_based' => $saved['plant_based'] ?? false,
        ]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sex' => ['required', 'in:female,male'],
            'age' => ['required', 'integer', 'between:18,90'],
            'height' => ['required', 'numeric', 'between:120,230'],
            'weight' => ['required', 'numeric', 'between:30,300'],
            'goal' => ['required', 'in:lose,maintain,gain'],
            'goal_style' => ['required', Rule::in(NutritionCalculator::STYLES[$request->string('goal')->toString()] ?? [])],
            'experience' => ['required', 'in:beginner,intermediate,advanced'],
            'diet' => ['required', 'in:balanced,high_carb,low_carb'],
            'meals' => ['required', 'integer', 'between:2,6'],
            'body_fat' => ['nullable', 'numeric', 'between:5,60'],
            'plant_based' => ['required', 'boolean'],
            'goal_weight' => ['nullable', 'numeric', 'between:30,300'],
            'routine' => ['required', 'in:sitting,standing,physical'],
            'exercise' => ['required', 'in:none,light,strength,cardio,mixed,intense'],
            'days' => ['required', 'integer', 'between:0,7'],
            'minutes' => ['required', 'integer', 'between:0,180'],
            'special' => ['declined'],
            'auto' => ['required', 'boolean'],
            'kcal' => ['exclude_if:auto,true', 'required', 'integer', 'between:1200,6000'],
            'protein' => ['exclude_if:auto,true', 'required', 'integer', 'between:0,500'],
            'carbs' => ['exclude_if:auto,true', 'required', 'integer', 'between:0,900'],
            'fat' => ['exclude_if:auto,true', 'required', 'integer', 'between:0,300'],
        ], [
            'age.between' => 'This calculator is for adults aged 18 to 90.',
            'special.declined' => 'Please ask a doctor or dietitian for your target.',
        ]);

        $this->checkUnderweight($data);

        if (! $data['auto']) {
            $fromMacros = $data['protein'] * 4 + $data['carbs'] * 4 + $data['fat'] * 9;

            if (abs($fromMacros - $data['kcal']) > $data['kcal'] * 0.1) {
                throw ValidationException::withMessages(['kcal' => "Your macros add up to {$fromMacros} kcal. Make them close to your calories."]);
            }
        }

        $profile = array_merge($this->profile($request), collect($data)->except(['name', 'special', 'kcal'])->all());

        $request->user()->forceFill(['name' => $data['name']]);
        $this->save($request, $profile, $data['kcal'] ?? null);

        return back();
    }

    public function weight(Request $request)
    {
        $data = $request->validate([
            'kg' => ['required', 'numeric', 'between:30,300'],
            'date' => ['required', 'date_format:Y-m-d'],
        ]);

        $profile = $this->profile($request);
        $weights = collect($profile['weights'] ?? [])->keyBy('date');
        $weights[$data['date']] = ['date' => $data['date'], 'kg' => (float) $data['kg']];

        $profile['weights'] = $weights->sortKeys()->values()->take(-100)->values()->all();
        $profile['weight'] = end($profile['weights'])['kg'];

        $profile = $this->applySafetyRules($profile);

        $this->save($request, $profile, $request->user()->daily_kcal_target);

        return back();
    }

    public function deleteWeight(Request $request, string $date)
    {
        $profile = $this->profile($request);
        $weights = collect($profile['weights'] ?? [])->reject(fn ($entry) => $entry['date'] === $date)->values()->all();

        $profile['weights'] = $weights;

        // Go back to the latest remaining entry. With none left, keep the current weight
        if ($weights) {
            $profile['weight'] = end($weights)['kg'];
            $profile = $this->applySafetyRules($profile);
        }

        $this->save($request, $profile, $request->user()->daily_kcal_target);

        return back();
    }

    private function applySafetyRules(array $profile): array
    {
        // If the new weight makes weight loss unsafe, stop losing
        if (($profile['goal'] ?? '') === 'lose' && isset($profile['height']) && $profile['weight'] / (($profile['height'] / 100) ** 2) < 18.5) {
            $profile['goal'] = 'maintain';
            $profile['goal_style'] = 'steady';
        }

        // Fast loss is only for a BMI of 25 or more
        if (($profile['goal_style'] ?? '') === 'fast' && isset($profile['height']) && $profile['weight'] / (($profile['height'] / 100) ** 2) < 25) {
            $profile['goal_style'] = 'moderate';
        }

        return $profile;
    }

    private function profile(Request $request): array
    {
        return json_decode($request->user()->body_profile ?? '[]', true) ?: [];
    }

    private function checkUnderweight(array $data): void
    {
        $square = ($data['height'] / 100) ** 2;

        if ($data['goal'] === 'lose' && $data['weight'] / $square < 18.5) {
            throw ValidationException::withMessages(['goal' => 'Weight loss is not recommended for your height and weight. Please talk to a doctor.']);
        }

        if ($data['goal_style'] === 'fast' && $data['weight'] / $square < 25) {
            throw ValidationException::withMessages(['goal_style' => 'Fast weight loss is not recommended for your height and weight. Please choose Steady or Gentle.']);
        }

        if (! empty($data['goal_weight']) && $data['goal_weight'] / $square < 18.5) {
            throw ValidationException::withMessages(['goal_weight' => 'That goal weight is below the healthy range for your height.']);
        }
    }

    private function save(Request $request, array $p, ?int $kcal): void
    {
        if (($p['auto'] ?? false) && isset($p['sex'], $p['age'], $p['height'], $p['weight'], $p['routine'])) {
            [$kcal, $p] = NutritionCalculator::calculate($p);
        } else {
            unset($p['result']);
        }

        $request->user()->forceFill(['daily_kcal_target' => $kcal, 'body_profile' => json_encode($p)])->save();
    }
}