<?php

namespace App\GraphQL\Mutations\Concerns;

use App\Models\FinanceAccount;
use App\Models\FinanceCategory;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

trait ValidatesFinanceTransaction
{
    protected function validateFinanceTransaction(array $args, GraphQLContext $context): array
    {
        $validated = Validator::make($args, [
            'type' => ['required', Rule::in(['expense', 'income', 'transfer'])],
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'title' => ['nullable', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:5000'],
            'occurredAt' => ['required', 'date'],
            'repeat' => [
                'sometimes',
                'nullable',
                Rule::in(['never', 'daily', 'weekdays', 'weekly', 'biweekly', 'monthly', 'yearly']),
            ],
            'categoryId' => ['nullable', 'integer'],
            'accountId' => ['nullable', 'integer'],
            'fromAccountId' => ['nullable', 'integer'],
            'toAccountId' => ['nullable', 'integer'],
        ])->validate();

        $userId = $context->user()->id;
        $type = $validated['type'];
        $data = [
            'type' => $type,
            'amount' => round((float) $validated['amount'], 2),
            'title' => trim((string) ($validated['title'] ?? '')),
            'note' => isset($validated['note']) && trim((string) $validated['note']) !== ''
                ? trim((string) $validated['note'])
                : null,
            'occurred_at' => Carbon::parse($validated['occurredAt']),
            'repeat' => $validated['repeat'] ?? 'never',
            'category_id' => null,
            'account_id' => null,
            'from_account_id' => null,
            'to_account_id' => null,
        ];

        if ($type === 'transfer') {
            if (empty($validated['fromAccountId']) || empty($validated['toAccountId'])) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'fromAccountId' => 'Choose both accounts for a transfer.',
                ]);
            }
            if ((int) $validated['fromAccountId'] === (int) $validated['toAccountId']) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'toAccountId' => 'Choose two different accounts for a transfer.',
                ]);
            }
            $from = FinanceAccount::query()
                ->where('id', $validated['fromAccountId'])
                ->where('user_id', $userId)
                ->first();
            $to = FinanceAccount::query()
                ->where('id', $validated['toAccountId'])
                ->where('user_id', $userId)
                ->first();
            if (! $from || ! $to) {
                throw new \GraphQL\Error\Error('Account not found.');
            }
            $data['from_account_id'] = $from->id;
            $data['to_account_id'] = $to->id;

            return $data;
        }

        if (empty($validated['accountId'])) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'accountId' => 'Choose an account.',
            ]);
        }
        $account = FinanceAccount::query()
            ->where('id', $validated['accountId'])
            ->where('user_id', $userId)
            ->first();
        if (! $account) {
            throw new \GraphQL\Error\Error('Account not found.');
        }
        $data['account_id'] = $account->id;

        if (! empty($validated['categoryId'])) {
            $category = FinanceCategory::query()
                ->where('id', $validated['categoryId'])
                ->where('user_id', $userId)
                ->first();
            if (! $category) {
                throw new \GraphQL\Error\Error('Category not found.');
            }
            if ($category->type !== $type) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'categoryId' => 'Choose a category that matches this transaction type.',
                ]);
            }
            $data['category_id'] = $category->id;
        } else {
            $category = FinanceCategory::query()
                ->where('user_id', $userId)
                ->where('type', $type)
                ->where('name', 'Other')
                ->first();
            if ($category) {
                $data['category_id'] = $category->id;
            }
        }

        return $data;
    }
}
