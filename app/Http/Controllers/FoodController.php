<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class FoodController extends Controller
{
    public function lookup(Request $request)
    {
        $query = $request->validate(['query' => ['required', 'string', 'max:60']])['query'];

        $response = Http::withToken(config('services.openai.key'))
            ->timeout(30)
            ->post('https://api.openai.com/v1/chat/completions', [
                'model' => config('services.openai.model', 'gpt-6-luna'),
                'response_format' => ['type' => 'json_object'],
                'messages' => [
                    ['role' => 'system', 'content' => 'Return JSON with keys name, category (Poultry, Grains, Fish, Fruits, Vegetables, Dairy, Protein or Other), kcal, protein, carbs, fat: typical values per 100 g as numbers. If the text is not a food, return {}.'],
                    ['role' => 'user', 'content' => $query],
                ],
            ])->throw();

        $food = json_decode($response->json('choices.0.message.content'), true) ?? [];

        return validator($food, [
            'name' => ['required', 'string', 'max:60'],
            'category' => ['required', 'string', 'max:20'],
            'kcal' => ['required', 'numeric', 'between:0,900'],
            'protein' => ['required', 'numeric', 'between:0,100'],
            'carbs' => ['required', 'numeric', 'between:0,100'],
            'fat' => ['required', 'numeric', 'between:0,100'],
        ])->validate();
    }
}
