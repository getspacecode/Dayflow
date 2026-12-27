<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::disableForeignKeyConstraints();
        foreach ([
            'event_attendees',
            'tag_task',
            'habit_checkins',
            'notifications',
            'finance_bills',
            'finance_budgets',
            'finance_transactions',
            'finance_accounts',
            'finance_categories',
            'notes',
            'goals',
            'habits',
            'reminders',
            'events',
            'tasks',
            'tags',
            'projects',
            'areas',
        ] as $table) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('DROP TABLE IF EXISTS "'.$table.'" CASCADE');
            } else {
                Schema::dropIfExists($table);
            }
        }
        Schema::enableForeignKeyConstraints();

        Schema::create('workspaces', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->uuid('owner_id');
            $table->timestamps();
            $table->foreign('owner_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::create('workspace_members', function (Blueprint $table) {
            $table->uuid('workspace_id');
            $table->uuid('user_id');
            $table->string('role')->default('editor');
            $table->timestamps();
            $table->primary(['workspace_id', 'user_id']);
            $table->foreign('workspace_id')->references('id')->on('workspaces')->cascadeOnDelete();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::create('workspace_invites', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('workspace_id');
            $table->string('email');
            $table->string('role')->default('editor');
            $table->string('code', 16)->unique();
            $table->uuid('invited_by');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('expires_at');
            $table->timestamps();
            $table->foreign('workspace_id')->references('id')->on('workspaces')->cascadeOnDelete();
        });

        Schema::create('commits', function (Blueprint $table) {
            $table->string('id', 40)->primary();
            $table->uuid('workspace_id');
            $table->string('parent_id', 40)->nullable();
            $table->string('parent2_id', 40)->nullable();
            $table->string('branch');
            $table->text('message');
            $table->string('author_id', 64);
            $table->string('device_id', 40);
            $table->bigInteger('created_at');
            $table->boolean('partial')->default(false);
            $table->index(['workspace_id', 'branch']);
            $table->foreign('workspace_id')->references('id')->on('workspaces')->cascadeOnDelete();
        });

        $jsonType = DB::getDriverName() === 'pgsql' ? 'jsonb' : 'json';
        Schema::create('versions', function (Blueprint $table) use ($jsonType) {
            $table->string('id', 40)->primary();
            $table->uuid('workspace_id');
            $table->string('entity_id', 40);
            $table->string('type', 64);
            $table->string('parent_id', 40)->nullable();
            $table->string('parent2_id', 40)->nullable();
            $table->string('commit_id', 40);
            $table->{$jsonType}('data');
            $table->boolean('deleted')->default(false);
            $table->integer('schema_v')->default(1);
            $table->index(['workspace_id', 'entity_id']);
            $table->index(['workspace_id', 'commit_id']);
            $table->foreign('workspace_id')->references('id')->on('workspaces')->cascadeOnDelete();
        });

        Schema::create('refs', function (Blueprint $table) {
            $table->uuid('workspace_id');
            $table->string('name');
            $table->string('commit_id', 40)->nullable();
            $table->primary(['workspace_id', 'name']);
            $table->foreign('workspace_id')->references('id')->on('workspaces')->cascadeOnDelete();
        });

        Schema::create('entity_heads', function (Blueprint $table) {
            $table->uuid('workspace_id');
            $table->string('branch');
            $table->string('entity_id', 40);
            $table->string('version_id', 40);
            $table->primary(['workspace_id', 'branch', 'entity_id']);
            $table->foreign('workspace_id')->references('id')->on('workspaces')->cascadeOnDelete();
        });

        Schema::create('devices', function (Blueprint $table) {
            $table->string('id', 40)->primary();
            $table->uuid('user_id');
            $table->string('name');
            $table->timestamp('last_seen_at')->nullable();
            $table->timestamps();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('devices');
        Schema::dropIfExists('entity_heads');
        Schema::dropIfExists('refs');
        Schema::dropIfExists('versions');
        Schema::dropIfExists('commits');
        Schema::dropIfExists('workspace_invites');
        Schema::dropIfExists('workspace_members');
        Schema::dropIfExists('workspaces');
    }
};
