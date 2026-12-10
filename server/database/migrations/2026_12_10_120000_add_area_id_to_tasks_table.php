<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->foreignId('area_id')
                ->nullable()
                ->constrained('areas')
                ->cascadeOnDelete();
        });

        DB::statement(
            'UPDATE tasks SET area_id = projects.area_id
             FROM projects
             WHERE tasks.project_id = projects.id'
        );

        DB::statement('ALTER TABLE tasks ALTER COLUMN area_id SET NOT NULL');
        DB::statement('ALTER TABLE tasks ALTER COLUMN project_id DROP NOT NULL');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('ALTER TABLE tasks ALTER COLUMN project_id SET NOT NULL');

        Schema::table('tasks', function (Blueprint $table) {
            $table->dropConstrainedForeignId('area_id');
        });
    }
};
