<?php

namespace App\Support;

// One place that decides calories and macros, so every page agrees
class NutritionCalculator
{
  // Allowed styles per goal. The first one is the default.
  public const STYLES = [
    'maintain' => ['steady', 'recomp', 'performance'],
    'lose' => ['moderate', 'gradual', 'fast'],
    'gain' => ['lean', 'bulk', 'healthy'],
  ];

  // Weekly weight loss as a share of body weight
  private const LOSS_RATE = ['gradual' => 0.0025, 'moderate' => 0.005, 'fast' => 0.0075];

  // Calorie surplus: newer lifters can use more, advanced lifters need less
  private const SURPLUS = [
    'lean' => ['beginner' => 0.10, 'intermediate' => 0.08, 'advanced' => 0.05],
    'bulk' => ['beginner' => 0.20, 'intermediate' => 0.15, 'advanced' => 0.10],
    'healthy' => ['beginner' => 0.15, 'intermediate' => 0.15, 'advanced' => 0.15],
  ];

  private const FAT_SHARE = ['balanced' => 0.27, 'high_carb' => 0.22, 'low_carb' => 0.35];

  /**
   * Takes a body profile and returns it with protein, carbs, fat and result filled in.
   *
   * @return array{0: int, 1: array} calories and the updated profile
   */
  public static function calculate(array $p): array
  {
    $goal = $p['goal'];
    $style = in_array($p['goal_style'] ?? null, self::STYLES[$goal], true) ? $p['goal_style'] : self::STYLES[$goal][0];
    $male = $p['sex'] === 'male';
    $lean = empty($p['body_fat']) ? null : $p['weight'] * (1 - $p['body_fat'] / 100);

    // Katch-McArdle when body fat is known, otherwise Mifflin-St Jeor
    $bmr = $lean
      ? 370 + 21.6 * $lean
      : 10 * $p['weight'] + 6.25 * $p['height'] - 5 * $p['age'] + ($male ? 5 : -161);

    $routine = $bmr * ['sitting' => 1.2, 'standing' => 1.35, 'physical' => 1.55][$p['routine']];
    $met = ['none' => 1, 'light' => 3, 'strength' => 4, 'cardio' => 7, 'mixed' => 5.5, 'intense' => 8][$p['exercise']];
    $exercise = ($met - 1) * $p['weight'] * ($p['minutes'] / 60) * ($p['days'] / 7);
    $maintain = min($routine + $exercise, $bmr * 2.2);
    $floor = $male ? 1500 : 1200;

    $kcal = (int) round(match ($goal) {
      // 7700 kcal is roughly 1 kg of body weight. Never cut more than 25%.
      'lose' => max(
        min($floor, $maintain),
        $maintain - min($p['weight'] * self::LOSS_RATE[$style] * 7700 / 7, $maintain * 0.25),
      ),
      'gain' => $maintain * (1 + self::SURPLUS[$style][$p['experience'] ?? 'beginner']),
      default => $style === 'recomp' ? max(min($floor, $maintain), $maintain * 0.95) : $maintain,
    });

    $trains = $p['days'] > 0 && in_array($p['exercise'], ['strength', 'mixed', 'intense'], true);
    $active = $p['days'] > 0 && $p['exercise'] !== 'none';

    // Protein in grams per kg of body weight
    $perKg = match ($goal) {
      'lose' => ($trains ? 2.0 : ($active ? 1.8 : 1.6)) + ($style === 'fast' ? 0.2 : 0),
      'gain' => ['lean' => 1.8, 'bulk' => 1.7, 'healthy' => $trains ? 1.6 : 1.4][$style],
      default => ['recomp' => 2.0, 'performance' => 1.8, 'steady' => $active ? 1.6 : 1.2][$style],
    };

    if (! empty($p['plant_based'])) {
      $perKg = min($perKg * 1.1, 2.4);
    }

    // Cap the weight used, so a high body weight does not inflate protein
    $reference = min($p['weight'], 27 * ($p['height'] / 100) ** 2);
    $protein = $reference * $perKg;

    if ($goal === 'lose' && $trains && $lean) {
      $protein = max($protein, $lean * 2.3);
    }

    $p['goal_style'] = $style;
    $p['protein'] = (int) round(min($protein, $kcal * 0.35 / 4));

    $fat = max($kcal * self::FAT_SHARE[$p['diet'] ?? 'balanced'] / 9, $reference * 0.6);
    $p['fat'] = (int) round(min($fat, $kcal * 0.35 / 9));
    $p['carbs'] = (int) max(0, round(($kcal - $p['protein'] * 4 - $p['fat'] * 9) / 4));

    $p['result'] = [
      'maintain' => (int) round($maintain),
      'weekly_kg' => round(($kcal - $maintain) * 7 / 7700, 2),
      'fiber' => (int) round($kcal * 14 / 1000),
    ];

    return [$kcal, $p];
  }
}
