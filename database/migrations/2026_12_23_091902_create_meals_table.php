<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('meals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20);
            $table->dateTime('eaten_at');
            $table->json('items');
            $table->mediumText('thumbnail')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'eaten_at']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->unsignedSmallInteger('daily_kcal_target')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('meals');
        Schema::table('users', fn(Blueprint $table) => $table->dropColumn('daily_kcal_target'));
    }
};
