<?php

namespace App\GraphQL\Queries;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class SyncPull
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): string
    {
        $userId = $context->user()->id;
        $since = ! empty($args['since'] ?? null) ? Carbon::parse($args['since'])->utc() : null;

        $payload = [];
        foreach ([
            'areas',
            'projects',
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
        ] as $table) {
            $payload[$table] = [];
        }

        $rows = function (string $table) use ($userId, $since) {
            $query = DB::table($table)->where('user_id', $userId);
            if ($since) {
                $query->where('updated_at', '>', $since->format('Y-m-d H:i:s'));
            }
            return $query->get();
        };

        foreach ($rows('areas') as $row) {
            $payload['areas'][] = $this->base($row) + [
                'name' => $row->name,
                'color' => $row->color,
                'icon' => $row->icon,
            ];
        }

        foreach ($rows('projects') as $row) {
            $payload['projects'][] = $this->base($row) + [
                'title' => $row->title,
                'desc' => $row->desc,
                'color' => $row->color,
                'status' => $row->status,
                'startAt' => $this->ts($row->start_at),
                'dueAt' => $this->ts($row->due_at),
                'completedAt' => $this->ts($row->completed_at),
                'areaId' => $row->area_id,
            ];
        }

        foreach ($rows('tags') as $row) {
            $payload['tags'][] = $this->base($row) + ['name' => $row->name];
        }

        $taskRows = $rows('tasks');
        $taskTags = [];
        if ($taskRows->isNotEmpty()) {
            foreach (DB::table('tag_task')->whereIn('task_id', $taskRows->pluck('id'))->get() as $pivot) {
                $taskTags[$pivot->task_id][] = $pivot->tags_id;
            }
        }
        foreach ($taskRows as $row) {
            $payload['tasks'][] = $this->base($row) + [
                'title' => $row->title,
                'note' => $row->note,
                'dueAt' => $this->ts($row->due_at),
                'priority' => (int) $row->priority,
                'reminder' => (int) $row->reminder,
                'repeat' => $row->repeat,
                'completed' => (bool) $row->completed,
                'notificationId' => $row->notification_id,
                'projectId' => $row->project_id,
                'areaId' => $row->area_id,
                'tagIds' => $taskTags[$row->id] ?? [],
            ];
        }

        $eventRows = $rows('events');
        $eventAttendees = [];
        if ($eventRows->isNotEmpty()) {
            foreach (DB::table('events_attendees')->whereIn('event_id', $eventRows->pluck('id'))->get() as $attendee) {
                $eventAttendees[$attendee->event_id][] = [
                    'id' => (string) $attendee->id,
                    'name' => $attendee->name,
                ];
            }
        }
        foreach ($eventRows as $row) {
            $payload['events'][] = $this->base($row) + [
                'title' => $row->title,
                'note' => $row->note,
                'date' => $this->date($row->date),
                'startTime' => $this->time($row->start_time),
                'endTime' => $this->time($row->end_time),
                'allDay' => (bool) $row->all_day,
                'location' => $row->location,
                'reminder' => (int) $row->remember,
                'repeat' => $row->repeat,
                'notificationId' => $row->notification_id,
                'projectId' => $row->project_id,
                'areaId' => $row->area_id,
                'attendees' => $eventAttendees[$row->id] ?? [],
            ];
        }

        foreach ($rows('reminders') as $row) {
            $payload['reminders'][] = $this->base($row) + [
                'title' => $row->title,
                'note' => $row->note,
                'remindAt' => $this->ts($row->remind_at),
                'repeat' => $row->repeat,
                'completed' => (bool) $row->completed,
                'completedAt' => $this->ts($row->completed_at),
                'projectId' => $row->project_id,
                'billId' => $row->bill_id,
            ];
        }

        $habitRows = $rows('habits');
        $habitCheckins = [];
        if ($habitRows->isNotEmpty()) {
            foreach (DB::table('habit_checkins')->whereIn('habit_id', $habitRows->pluck('id'))->get() as $checkin) {
                $habitCheckins[$checkin->habit_id][] = [
                    'id' => (string) $checkin->id,
                    'date' => $this->date($checkin->date),
                ];
            }
        }
        foreach ($habitRows as $row) {
            $targetDays = is_string($row->target_days)
                ? json_decode($row->target_days, true)
                : $row->target_days;
            $payload['habits'][] = $this->base($row) + [
                'title' => $row->title,
                'icon' => $row->icon,
                'frequency' => $row->frequency,
                'targetDays' => is_array($targetDays) ? $targetDays : [0, 1, 2, 3, 4, 5, 6],
                'reminderTime' => $this->time($row->reminder_time),
                'areaId' => $row->area_id,
                'checkins' => $habitCheckins[$row->id] ?? [],
            ];
        }

        foreach ($rows('goals') as $row) {
            $payload['goals'][] = $this->base($row) + [
                'title' => $row->title,
                'measureType' => $row->measure_type,
                'targetValue' => (float) $row->target_value,
                'startValue' => (float) $row->start_value,
                'currentValue' => (float) $row->current_value,
                'unit' => $row->unit,
                'note' => $row->note,
                'deadline' => $this->date($row->deadline),
                'areaId' => $row->area_id,
                'projectId' => $row->project_id,
            ];
        }

        foreach ($rows('notes') as $row) {
            $payload['notes'][] = $this->base($row) + [
                'title' => $row->title,
                'content' => $row->content,
                'areaId' => $row->area_id,
            ];
        }

        foreach ($rows('finance_accounts') as $row) {
            $payload['finance_accounts'][] = $this->base($row) + [
                'name' => $row->name,
                'type' => $row->type,
                'startingBalance' => (float) $row->starting_balance,
                'color' => $row->color,
                'currency' => $row->currency,
                'includeInTotal' => (bool) $row->include_in_total,
            ];
        }

        foreach ($rows('finance_categories') as $row) {
            $payload['finance_categories'][] = $this->base($row) + [
                'name' => $row->name,
                'type' => $row->type,
                'icon' => $row->icon,
                'color' => $row->color,
            ];
        }

        foreach ($rows('finance_transactions') as $row) {
            $payload['finance_transactions'][] = $this->base($row) + [
                'type' => $row->type,
                'title' => $row->title,
                'amount' => (float) $row->amount,
                'note' => $row->note,
                'occurredAt' => $this->ts($row->occurred_at),
                'repeat' => $row->repeat,
                'categoryId' => $row->category_id,
                'accountId' => $row->account_id,
                'fromAccountId' => $row->from_account_id,
                'toAccountId' => $row->to_account_id,
            ];
        }

        foreach ($rows('finance_budgets') as $row) {
            $payload['finance_budgets'][] = $this->base($row) + [
                'categoryId' => $row->category_id,
                'limitAmount' => (float) $row->limit_amount,
                'period' => $row->period,
                'alertThreshold' => (int) $row->alert_threshold,
                'carryOver' => (bool) $row->carry_over,
                'startsOn' => $this->date($row->starts_on),
            ];
        }

        foreach ($rows('finance_bills') as $row) {
            $payload['finance_bills'][] = $this->base($row) + [
                'name' => $row->name,
                'amount' => (float) $row->amount,
                'categoryId' => $row->category_id,
                'accountId' => $row->account_id,
                'repeat' => $row->repeat,
                'nextDue' => $this->date($row->next_due),
                'reminderDays' => (int) $row->reminder_days,
            ];
        }

        foreach ($rows('notifications') as $row) {
            $payload['notifications'][] = $this->base($row) + [
                'type' => $row->type,
                'title' => $row->title,
                'body' => $row->body,
                'readAt' => $this->ts($row->read_at),
            ];
        }

        return json_encode($payload);
    }

    private function base(object $row): array
    {
        return [
            'id' => $row->id,
            'createdAt' => $this->ts($row->created_at),
            'updatedAt' => $this->ts($row->updated_at),
            'deletedAt' => $this->ts($row->deleted_at),
        ];
    }

    private function ts($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->utc()->format('Y-m-d\TH:i:s.v\Z');
    }

    private function date($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->format('Y-m-d');
    }

    private function time($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->format('H:i');
    }
}
