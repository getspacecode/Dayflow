<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->foreignUuid('user_id')
                ->nullable()
                ->after('id')
                ->constrained()
                ->cascadeOnDelete();
            $table->boolean('all_day')->default(false)->after('date');
        });

        DB::statement('ALTER TABLE events ALTER COLUMN project_id DROP NOT NULL');
        DB::statement('ALTER TABLE events ALTER COLUMN area_id DROP NOT NULL');
        DB::statement('ALTER TABLE events ALTER COLUMN notification_id DROP NOT NULL');
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn('all_day');
        });
    }
};
