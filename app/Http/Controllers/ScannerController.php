<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Inertia;

class ScannerController extends Controller
{
    public function index()
    {
        return Inertia::render('scanner');
    }

    // Step 1: general food names only, so the loading screen can show them
    public function identify(Request $request)
    {
        $data = $request->validate(['image' => ['required', 'string', 'starts_with:data:image/jpeg;base64,', 'max:4000000']]);

        return response()->json($this->ask(
            <<<'PROMPT'
            Identify every food and drink the person is about to consume in this photo, from any cuisine.
            - Use short general names (Chicken, Pork, Rice, Noodles, Egg, Vegetables), not dish names.
            - Split mixed dishes into main components, including soup or broth.
            - Report only what you can actually see. Include visible sides and drinks. List "Sauce" only if you see it. Do not list "Cooking oil" unless oil is visible.
            - If you cannot tell what something is, call it "Unknown food" or a broader name such as "Meat". Do not guess the type.
            - List each food once. Never invent food hidden from view.
            - Ignore decorations, utensils and anything outside the meal.
            - If there is no food or drink, return an empty list.
            PROMPT,
            $data['image'],
            ['foods' => ['type' => 'array', 'items' => ['type' => 'string']]],
        ));
    }

    // Step 2: portions and nutrition
    public function nutrition(Request $request)
    {
        $data = $request->validate([
            'image' => ['nullable', 'string', 'starts_with:data:image/jpeg;base64,', 'max:4000000'],
            'foods' => ['required_without:notes', 'array', 'max:20'],
            'foods.*' => ['required', 'string', 'max:60'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        $number = ['type' => 'number'];
        $item = $this->object([
            'name' => ['type' => 'string'],
            'grams' => $number,
            'kcal' => $number,
            'protein' => $number,
            'carbs' => $number,
            'fat' => $number,
            'confidence' => $number,
            'basis' => ['type' => 'string'],
        ]);

        return response()->json($this->ask(
            <<<'PROMPT'
            You are a careful dietitian. Estimate the portion and nutrition of each listed food.
            Portion (grams, edible and cooked):
            - Use visible references: plate or bowl (dinner plates are usually 23 to 28 cm), hand, fingers, utensils.
            - Consider area, height and gaps. Count pieces and estimate weight per piece.
            - Do not inflate portions because of a close-up. If unsure, choose the most likely middle value, not the high end.
            - Re-check any single portion above 250 g against the references before answering.
            Nutrition:
            - Give kcal, protein, carbs and fat PER 100 GRAMS, matching the food as prepared (fried, grilled, boiled, raw).
            - Use standard food composition values such as USDA. A readable package label overrides them.
            - Glazes and marinades add carbs. If sauce or oil is listed separately, do not count it again in other foods.
            - kcal should roughly equal 4 x protein + 4 x carbs + 9 x fat.
            Keep the same names and return one item per food. Confidence (0 to 100) reflects how sure you are of the portion.
            If there is no photo, use one typical serving.
            basis: one short plain sentence saying what is visible and what you assumed (for example: "About 8 grilled cubes; thickness and oil are assumed"). Be honest about anything you cannot see. Without a photo, say it is a typical serving. If the user gave the weight, say so. Give low confidence when the food is blurry, covered or unclear.
            PROMPT
                . "\n\nFoods: " . (empty($data['foods']) ? 'take them from the user\'s description below, one item per food, with short names without quantities.' : implode(', ', $data['foods']))
                . (empty($data['notes']) ? '' : "\nThe user's stated weights and ingredients override your visual estimate: " . $data['notes']),
            $data['image'] ?? null,
            ['items' => ['type' => 'array', 'items' => $item]],
        ));
    }

    private function object(array $properties): array
    {
        return ['type' => 'object', 'properties' => $properties, 'required' => array_keys($properties), 'additionalProperties' => false];
    }

    private function ask(string $prompt, ?string $image, array $properties): array
    {
        set_time_limit(200);

        $content = [['type' => 'text', 'text' => $prompt]];

        if ($image) {
            $content[] = ['type' => 'image_url', 'image_url' => ['url' => $image, 'detail' => 'high']];
        }

        $response = Http::withToken(config('services.openai.key'))
            ->timeout(150)
            ->post('https://api.openai.com/v1/chat/completions', [
                'model' => config('services.openai.model'),
                'messages' => [['role' => 'user', 'content' => $content]],
                'response_format' => [
                    'type' => 'json_schema',
                    'json_schema' => ['name' => 'result', 'strict' => true, 'schema' => $this->object($properties)],
                ],
            ]);

        if ($response->failed()) {
            logger()->error('OpenAI error', ['body' => $response->body()]);
            abort(502, 'The analysis failed. Please try again.');
        }

        $result = json_decode($response->json('choices.0.message.content') ?? '', true);
        abort_unless(is_array($result), 502, 'The analysis failed. Please try again.');

        return $result;
    }
}
