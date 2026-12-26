<?php

namespace App\GraphQL\Mutations;

use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;
use Throwable;

class SyncPush
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): string
    {
        $userId = $context->user()->id;

        try {
            $changes = json_decode($args['changes'], true, 512, JSON_THROW_ON_ERROR);
            if (! is_array($changes)) {
                throw new Error('Invalid sync payload.');
            }

            $specs = [
                'areas' => ['areas', [
                    'name' => ['name', 'string', ''],
                    'color' => ['color', 'string', '#6366F1'],
                    'icon' => ['icon', 'string', 'folder'],
                ]],
                'projects' => ['projects', [
                    'title' => ['title', 'string', ''],
                    'desc' => ['desc', 'string', null],
                    'color' => ['color', 'string', '#6366F1'],
                    'status' => ['status', 'string', 'active'],
                    'startAt' => ['start_at', 'datetime', null],
                    'dueAt' => ['due_at', 'datetime', null],
                    'completedAt' => ['completed_at', 'datetime', null],
                    'areaId' => ['area_id', 'uuid', null],
                ]],
                'tags' => ['tags', [
                    'name' => ['name', 'string', ''],
                ]],
                'tasks' => ['tasks', [
                    'title' => ['title', 'string', ''],
                    'note' => ['note', 'string', null],
                    'dueAt' => ['due_at', 'datetime', null],
                    'priority' => ['priority', 'int', 0],
                    'reminder' => ['reminder', 'int', 0],
                    'repeat' => ['repeat', 'string', 'never'],
                    'completed' => ['completed', 'bool', false],
                    'notificationId' => ['notification_id', 'string', null],
                    'projectId' => ['project_id', 'uuid', null],
                    'areaId' => ['area_id', 'uuid', null],
                ]],
                'finance_accounts' => ['finance_accounts', [
                    'name' => ['name', 'string', ''],
                    'type' => ['type', 'string', 'card'],
                    'startingBalance' => ['starting_balance', 'float', 0],
                    'color' => ['color', 'string', '#6366F1'],
                    'currency' => ['currency', 'string', 'EUR'],
                    'includeInTotal' => ['include_in_total', 'bool', true],
                ]],
                'finance_categories' => ['finance_categories', [
                    'name' => ['name', 'string', ''],
                    'type' => ['type', 'string', 'expense'],
                    'icon' => ['icon', 'string', 'more-horizontal'],
                    'color' => ['color', 'string', '#9CA3AF'],
                ]],
                'finance_budgets' => ['finance_budgets', [
                    'categoryId' => ['category_id', 'uuid', null],
                    'limitAmount' => ['limit_amount', 'float', 0],
                    'period' => ['period', 'string', 'monthly'],
                    'alertThreshold' => ['alert_threshold', 'int', 85],
                    'carryOver' => ['carry_over', 'bool', false],
                    'startsOn' => ['starts_on', 'date', null],
                ]],
                'finance_bills' => ['finance_bills', [
                    'name' => ['name', 'string', ''],
                    'amount' => ['amount', 'float', 0],
                    'categoryId' => ['category_id', 'uuid', null],
                    'accountId' => ['account_id', 'uuid', null],
                    'repeat' => ['repeat', 'string', 'monthly'],
                    'nextDue' => ['next_due', 'date', null],
                    'reminderDays' => ['reminder_days', 'int', 1],
                ]],
                'finance_transactions' => ['finance_transactions', [
                    'type' => ['type', 'string', 'expense'],
                    'title' => ['title', 'string', ''],
                    'amount' => ['amount', 'float', 0],
                    'note' => ['note', 'string', null],
                    'occurredAt' => ['occurred_at', 'datetime', null],
                    'repeat' => ['repeat', 'string', 'never'],
                    'categoryId' => ['category_id', 'uuid', null],
                    'accountId' => ['account_id', 'uuid', null],
                    'fromAccountId' => ['from_account_id', 'uuid', null],
                    'toAccountId' => ['to_account_id', 'uuid', null],
                ]],
                'events' => ['events', [
                    'title' => ['title', 'string', ''],
                    'note' => ['note', 'string', null],
                    'date' => ['date', 'date', null],
                    'startTime' => ['start_time', 'time', '00:00'],
                    'endTime' => ['end_time', 'time', '00:00'],
                    'allDay' => ['all_day', 'bool', false],
                    'location' => ['location', 'string', null],
                    'reminder' => ['remember', 'int', 0],
                    'repeat' => ['repeat', 'string', 'never'],
                    'notificationId' => ['notification_id', 'string', null],
                    'projectId' => ['project_id', 'uuid', null],
                    'areaId' => ['area_id', 'uuid', null],
                ]],
                'reminders' => ['reminders', [
                    'title' => ['title', 'string', ''],
                    'note' => ['note', 'string', null],
                    'remindAt' => ['remind_at', 'datetime', null],
                    'repeat' => ['repeat', 'string', 'never'],
                    'completed' => ['completed', 'bool', false],
                    'completedAt' => ['completed_at', 'datetime', null],
                    'projectId' => ['project_id', 'uuid', null],
                    'billId' => ['bill_id', 'uuid', null],
                ]],
                'habits' => ['habits', [
                    'title' => ['title', 'string', ''],
                    'icon' => ['icon', 'string', 'target'],
                    'frequency' => ['frequency', 'string', 'daily'],
                    'targetDays' => ['target_days', 'json', [0, 1, 2, 3, 4, 5, 6]],
                    'reminderTime' => ['reminder_time', 'time', null],
                    'areaId' => ['area_id', 'uuid', null],
                ]],
                'goals' => ['goals', [
                    'title' => ['title', 'string', ''],
                    'measureType' => ['measure_type', 'string', 'number'],
                    'targetValue' => ['target_value', 'float', 1],
                    'startValue' => ['start_value', 'float', 0],
                    'currentValue' => ['current_value', 'float', 0],
                    'unit' => ['unit', 'string', null],
                    'note' => ['note', 'string', null],
                    'deadline' => ['deadline', 'date', null],
                    'areaId' => ['area_id', 'uuid', null],
                    'projectId' => ['project_id', 'uuid', null],
                ]],
                'notes' => ['notes', [
                    'title' => ['title', 'string', ''],
                    'content' => ['content', 'string', null],
                    'areaId' => ['area_id', 'uuid', null],
                ]],
                'notifications' => ['notifications', [
                    'type' => ['type', 'string', 'general'],
                    'title' => ['title', 'string', ''],
                    'body' => ['body', 'string', ''],
                    'readAt' => ['read_at', 'datetime', null],
                ]],
            ];

            foreach ($specs as $entity => [$table, $fields]) {
                $records = $changes[$entity] ?? [];
                if (! is_array($records)) {
                    continue;
                }
                foreach ($records as $record) {
                    if (! is_array($record)) {
                        continue;
                    }
                    $this->upsertRecord($userId, $entity, $table, $fields, $record);
                }
            }

            return json_encode(['ok' => true]);
        } catch (Error $error) {
            throw $error;
        } catch (Throwable $error) {
            throw new Error('Sync failed: '.$error->getMessage());
        }
    }

    private function upsertRecord(
        string $userId,
        string $entity,
        string $table,
        array $fields,
        array $record,
    ): void {
        $id = $record['id'] ?? null;
        if (! is_string($id) || ! preg_match('/^[0-9a-f-]{36}$/i', $id)) {
            return;
        }

        $updatedAt = Carbon::parse($record['updatedAt'] ?? now())->utc();
        $existing = DB::table($table)->where('id', $id)->first();
        if ($existing && $existing->user_id !== $userId) {
            return;
        }
        if ($existing && Carbon::parse($existing->updated_at)->greaterThan($updatedAt)) {
            return;
        }

        $createdAt = Carbon::parse($record['createdAt'] ?? $record['updatedAt'] ?? now())->utc();
        $row = [
            'id' => $id,
            'user_id' => $userId,
            'created_at' => $createdAt->format('Y-m-d H:i:s'),
            'updated_at' => $updatedAt->format('Y-m-d H:i:s'),
            'deleted_at' => ! empty($record['deletedAt'])
                ? Carbon::parse($record['deletedAt'])->utc()->format('Y-m-d H:i:s')
                : null,
        ];

        foreach ($fields as $key => [$column, $type, $default]) {
            $value = array_key_exists($key, $record) ? $record[$key] : $default;
            $row[$column] = $this->value($value, $type);
        }

        if ($entity === 'projects' && $row['start_at'] === null) {
            $row['start_at'] = $row['created_at'];
        }
        if ($entity === 'tasks' && $row['due_at'] === null) {
            $row['due_at'] = null;
        }
        if ($entity === 'reminders' && $row['remind_at'] === null) {
            $row['remind_at'] = $row['created_at'];
        }
        if ($entity === 'finance_transactions' && $row['occurred_at'] === null) {
            $row['occurred_at'] = $row['created_at'];
        }
        if ($entity === 'events' && $row['date'] === null) {
            $row['date'] = $row['created_at'] === null ? now()->format('Y-m-d') : substr($row['created_at'], 0, 10);
        }
        if ($entity === 'finance_bills' && $row['next_due'] === null) {
            $row['next_due'] = substr($row['created_at'], 0, 10);
        }

        DB::table($table)->updateOrInsert(['id' => $id], $row);

        if ($entity === 'tasks' && array_key_exists('tagIds', $record)) {
            DB::table('tag_task')->where('task_id', $id)->delete();
            $tagIds = array_values(array_unique(array_filter(
                is_array($record['tagIds']) ? $record['tagIds'] : [],
                'is_string',
            )));
            if ($tagIds !== []) {
                $valid = DB::table('tags')
                    ->where('user_id', $userId)
                    ->whereIn('id', $tagIds)
                    ->pluck('id')
                    ->all();
                foreach ($valid as $tagId) {
                    DB::table('tag_task')->insert([
                        'task_id' => $id,
                        'tags_id' => $tagId,
                        'created_at' => $row['updated_at'],
                        'updated_at' => $row['updated_at'],
                    ]);
                }
            }
        }

        if ($entity === 'events' && array_key_exists('attendees', $record)) {
            DB::table('events_attendees')->where('event_id', $id)->delete();
            $names = [];
            foreach (is_array($record['attendees']) ? $record['attendees'] : [] as $attendee) {
                $name = is_array($attendee) ? ($attendee['name'] ?? null) : $attendee;
                if (is_string($name) && trim($name) !== '') {
                    $names[] = trim($name);
                }
            }
            foreach (array_unique($names) as $name) {
                DB::table('events_attendees')->insert([
                    'event_id' => $id,
                    'name' => $name,
                    'created_at' => $row['updated_at'],
                    'updated_at' => $row['updated_at'],
                ]);
            }
        }

        if ($entity === 'habits' && array_key_exists('checkins', $record)) {
            DB::table('habit_checkins')->where('habit_id', $id)->delete();
            $dates = [];
            foreach (is_array($record['checkins']) ? $record['checkins'] : [] as $checkin) {
                $date = is_array($checkin) ? ($checkin['date'] ?? null) : $checkin;
                if (is_string($date) && $date !== '') {
                    $dates[] = Carbon::parse($date)->format('Y-m-d');
                }
            }
            foreach (array_unique($dates) as $date) {
                DB::table('habit_checkins')->insert([
                    'habit_id' => $id,
                    'date' => $date,
                    'created_at' => $row['updated_at'],
                    'updated_at' => $row['updated_at'],
                ]);
            }
        }
    }

    private function value(mixed $value, string $type): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($type) {
            'datetime' => Carbon::parse($value)->utc()->format('Y-m-d H:i:s'),
            'date' => Carbon::parse($value)->format('Y-m-d'),
            'time' => Carbon::parse($value)->format('H:i'),
            'bool' => (bool) $value,
            'int' => (int) $value,
            'float' => (float) $value,
            'json' => json_encode($value),
            'uuid' => is_string($value) ? $value : null,
            default => (string) $value,
        };
    }
}
