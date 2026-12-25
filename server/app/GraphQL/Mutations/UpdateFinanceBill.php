<?php

namespace App\GraphQL\Mutations;

use App\GraphQL\Mutations\Concerns\SyncsBillReminder;
use App\Models\FinanceAccount;
use App\Models\FinanceBill;
use App\Models\FinanceCategory;
use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateFinanceBill
{
    use SyncsBillReminder;

    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceBill
    {
        $bill = FinanceBill::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $bill) {
            throw new Error('Bill not found.');
        }

        $validated = Validator::make($args, [
            'name' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'categoryId' => ['required', 'integer'],
            'accountId' => ['required', 'integer'],
            'repeat' => ['sometimes', 'nullable', Rule::in(['never', 'weekly', 'biweekly', 'monthly', 'yearly'])],
            'nextDue' => ['required', 'date_format:Y-m-d'],
            'reminderDays' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:30'],
        ])->validate();

        $userId = $context->user()->id;
        $category = FinanceCategory::query()
            ->where('id', $validated['categoryId'])
            ->where('user_id', $userId)
            ->first();
        $account = FinanceAccount::query()
            ->where('id', $validated['accountId'])
            ->where('user_id', $userId)
            ->first();
        if (! $category || ! $account) {
            throw new Error('Category or account not found.');
        }

        $bill->fill([
            'name' => trim($validated['name']),
            'amount' => round((float) $validated['amount'], 2),
            'category_id' => $category->id,
            'account_id' => $account->id,
            'repeat' => $validated['repeat'] ?? $bill->repeat,
            'next_due' => Carbon::createFromFormat('Y-m-d', $validated['nextDue'])->format('Y-m-d'),
            'reminder_days' => (int) ($validated['reminderDays'] ?? $bill->reminder_days),
        ]);
        $bill->save();

        $this->syncBillReminder($bill, $userId);

        return $bill->load(['category', 'account']);
    }
}
