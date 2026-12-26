<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        $uuidTables = [
            'areas',
            'tags',
            'tasks',
            'events',
            'reminders',
            'habits',
            'goals',
            'notes',
            'finance_accounts',
            'finance_categories',
            'finance_transactions',
            'finance_budgets',
            'finance_bills',
            'notifications',
        ];

        $maps = [];
        foreach ($uuidTables as $table) {
            $maps[$table] = [];
            foreach (DB::table($table)->pluck('id') as $id) {
                $maps[$table][(string) $id] = Str::uuid()->toString();
            }
        }

        $columnConversions = [
            'projects' => ['area_id' => ['areas', false]],
            'tasks' => ['area_id' => ['areas', false]],
            'events' => ['area_id' => ['areas', true]],
            'events_attendees' => ['event_id' => ['events', false]],
            'tag_task' => [
                'task_id' => ['tasks', false],
                'tags_id' => ['tags', false],
            ],
            'reminders' => ['bill_id' => ['finance_bills', true]],
            'habits' => ['area_id' => ['areas', true]],
            'habit_checkins' => ['habit_id' => ['habits', false]],
            'goals' => ['area_id' => ['areas', true]],
            'notes' => ['area_id' => ['areas', true]],
            'finance_transactions' => [
                'category_id' => ['finance_categories', true],
                'account_id' => ['finance_accounts', true],
                'from_account_id' => ['finance_accounts', true],
                'to_account_id' => ['finance_accounts', true],
            ],
            'finance_budgets' => ['category_id' => ['finance_categories', false]],
            'finance_bills' => [
                'category_id' => ['finance_categories', true],
                'account_id' => ['finance_accounts', true],
            ],
        ];

        $references = [
            ['projects', 'area_id', 'areas', 'cascade'],
            ['tasks', 'project_id', 'projects', 'cascade'],
            ['tasks', 'area_id', 'areas', 'cascade'],
            ['tag_task', 'task_id', 'tasks', 'cascade'],
            ['tag_task', 'tags_id', 'tags', 'cascade'],
            ['events', 'project_id', 'projects', 'cascade'],
            ['events', 'area_id', 'areas', 'cascade'],
            ['events_attendees', 'event_id', 'events', 'cascade'],
            ['reminders', 'project_id', 'projects', 'null'],
            ['reminders', 'bill_id', 'finance_bills', 'cascade'],
            ['habits', 'area_id', 'areas', 'null'],
            ['habit_checkins', 'habit_id', 'habits', 'cascade'],
            ['goals', 'area_id', 'areas', 'null'],
            ['goals', 'project_id', 'projects', 'null'],
            ['notes', 'area_id', 'areas', 'null'],
            ['finance_transactions', 'category_id', 'finance_categories', 'null'],
            ['finance_transactions', 'account_id', 'finance_accounts', 'null'],
            ['finance_transactions', 'from_account_id', 'finance_accounts', 'null'],
            ['finance_transactions', 'to_account_id', 'finance_accounts', 'null'],
            ['finance_budgets', 'category_id', 'finance_categories', 'cascade'],
            ['finance_bills', 'category_id', 'finance_categories', 'null'],
            ['finance_bills', 'account_id', 'finance_accounts', 'null'],
        ];

        foreach ($uuidTables as $table) {
            Schema::table($table, function (Blueprint $blueprint) {
                $blueprint->uuid('id_uuid')->nullable();
            });
        }
        foreach ($columnConversions as $table => $columns) {
            Schema::table($table, function (Blueprint $blueprint) use ($columns) {
                foreach (array_keys($columns) as $column) {
                    $blueprint->uuid($column.'_uuid')->nullable();
                }
            });
        }

        $allTables = array_unique(array_merge($uuidTables, array_keys($columnConversions)));
        foreach ($allTables as $table) {
            foreach (DB::table($table)->get() as $row) {
                $updates = [];
                if (isset($maps[$table][(string) $row->id])) {
                    $updates['id_uuid'] = $maps[$table][(string) $row->id];
                }
                foreach ($columnConversions[$table] ?? [] as $column => [$target]) {
                    $value = $row->{$column};
                    if ($value !== null) {
                        $updates[$column.'_uuid'] = $maps[$target][(string) $value] ?? null;
                    }
                }
                if ($updates !== []) {
                    DB::table($table)->where('id', $row->id)->update($updates);
                }
            }
        }

        foreach ($references as [$table, $column, $target, $onDelete]) {
            DB::statement(sprintf(
                'ALTER TABLE "%s" DROP CONSTRAINT IF EXISTS "%s_%s_foreign"',
                $table,
                $table,
                $column,
            ));
        }

        foreach ($uuidTables as $table) {
            DB::statement(sprintf('ALTER TABLE "%s" DROP CONSTRAINT IF EXISTS "%s_pkey"', $table, $table));
            Schema::table($table, function (Blueprint $blueprint) {
                $blueprint->dropColumn('id');
            });
            Schema::table($table, function (Blueprint $blueprint) {
                $blueprint->renameColumn('id_uuid', 'id');
            });
            DB::statement(sprintf('ALTER TABLE "%s" ALTER COLUMN "id" SET NOT NULL', $table));
            DB::statement(sprintf('ALTER TABLE "%s" ADD PRIMARY KEY ("id")', $table));
        }

        foreach ($columnConversions as $table => $columns) {
            foreach ($columns as $column => [$target, $nullable]) {
                Schema::table($table, function (Blueprint $blueprint) use ($column) {
                    $blueprint->dropColumn($column);
                });
                Schema::table($table, function (Blueprint $blueprint) use ($column) {
                    $blueprint->renameColumn($column.'_uuid', $column);
                });
                DB::statement(sprintf('ALTER TABLE "%s" ALTER COLUMN "%s" TYPE uuid USING "%s"::uuid', $table, $column, $column));
                if (! $nullable) {
                    DB::statement(sprintf('ALTER TABLE "%s" ALTER COLUMN "%s" SET NOT NULL', $table, $column));
                }
            }
        }

        foreach ($references as [$table, $column, $target, $onDelete]) {
            DB::statement(sprintf(
                'ALTER TABLE "%s" ADD CONSTRAINT "%s_%s_foreign" FOREIGN KEY ("%s") REFERENCES "%s" ("id") ON DELETE %s',
                $table,
                $table,
                $column,
                $column,
                $target,
                $onDelete === 'cascade' ? 'CASCADE' : 'SET NULL',
            ));
        }

        DB::statement('ALTER TABLE "tags" DROP CONSTRAINT IF EXISTS "tags_user_id_name_unique"');

        foreach (array_merge($uuidTables, ['projects']) as $table) {
            if (! Schema::hasColumn($table, 'deleted_at')) {
                Schema::table($table, function (Blueprint $blueprint) {
                    $blueprint->softDeletes();
                });
            }
        }
    }

    public function down(): void
    {
    }
};
