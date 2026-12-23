<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Meal extends Model
{
    protected $fillable = ['user_id', 'type', 'eaten_at', 'items', 'thumbnail'];

    protected function casts(): array
    {
        return ['items' => 'array', 'eaten_at' => 'datetime:Y-m-d\TH:i:s'];
    }
}
