<?php

namespace App\GraphQL\Mutations;

use App\Models\Notification;
use App\Models\Reminder;
use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CompleteReminder
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Reminder
    {
        $reminder = Reminder::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $reminder) {
            throw new Error('Reminder not found.');
        }

        $current = Carbon::parse($reminder->remind_at);
        $next = match ($reminder->repeat) {
            'daily' => $current->copy()->addDay(),
            'weekdays' => $this->nextWeekday($current),
            'weekly' => $current->copy()->addWeek(),
            'biweekly' => $current->copy()->addWeeks(2),
            'monthly' => $current->copy()->addMonthNoOverflow(),
            'yearly' => $current->copy()->addYearNoOverflow(),
            default => null,
        };

        if ($next) {
            $reminder->remind_at = $next;
            $reminder->completed = false;
            $reminder->completed_at = null;
        } else {
            $reminder->completed = true;
            $reminder->completed_at = now();
        }

        $reminder->save();
        Notification::record($context->user(), 'reminder', 'Reminder completed', $reminder->title);

        return $reminder->load('project');
    }

    private function nextWeekday(Carbon $date): Carbon
    {
        $next = $date->copy()->addDay();
        while ($next->isWeekend()) {
            $next->addDay();
        }
        return $next;
    }
}
