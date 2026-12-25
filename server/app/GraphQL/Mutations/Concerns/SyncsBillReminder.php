<?php

namespace App\GraphQL\Mutations\Concerns;

use App\Models\FinanceBill;
use App\Models\Reminder;
use Illuminate\Support\Carbon;

trait SyncsBillReminder
{
    protected function syncBillReminder(FinanceBill $bill, string $userId): void
    {
        $remindAt = Carbon::createFromFormat('Y-m-d', $bill->next_due)->setTime(9, 0);
        $remindAt->subDays((int) $bill->reminder_days);

        $reminder = Reminder::withoutGlobalScopes()
            ->where('bill_id', $bill->id)
            ->first();

        if (! $reminder) {
            $reminder = new Reminder();
            $reminder->user_id = $userId;
            $reminder->bill_id = $bill->id;
        }

        $reminder->fill([
            'title' => $bill->name,
            'note' => 'Bill payment due '.Carbon::createFromFormat('Y-m-d', $bill->next_due)->format('M j, Y'),
            'remind_at' => $remindAt,
            'repeat' => $bill->repeat,
            'completed' => false,
            'completed_at' => null,
        ]);
        $reminder->save();
    }
}
