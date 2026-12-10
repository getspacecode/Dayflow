<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->string('desc')->nullable();
            $table->string('color');
            $table->string('icon');
            $table->enum('status', ['active', 'completed', 'paused']);
            $table->dateTime('startAt');
            $table->dateTime('dueAt')->nullable();
            $table->dateTime('completedAt')->nullable();
            $table->string('areaId')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
