<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceAccount;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateFinanceAccount
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceAccount
    {
        $account = FinanceAccount::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $account) {
            throw new Error('Account not found.');
        }

        $validated = Validator::make($args, [
            'name' => ['required', 'string', 'max:80'],
            'type' => ['sometimes', 'nullable', Rule::in(['card', 'savings', 'cash', 'credit'])],
            'startingBalance' => ['sometimes', 'nullable', 'numeric'],
            'color' => ['sometimes', 'nullable', 'string', 'max:9'],
            'currency' => ['sometimes', 'nullable', 'string', 'max:8'],
            'includeInTotal' => ['sometimes', 'boolean'],
        ])->validate();

        $account->fill([
            'name' => trim($validated['name']),
            'type' => $validated['type'] ?? $account->type,
            'starting_balance' => array_key_exists('startingBalance', $validated)
                ? (float) ($validated['startingBalance'] ?? 0)
                : $account->starting_balance,
            'color' => $validated['color'] ?? $account->color,
            'currency' => $validated['currency'] ?? $account->currency,
            'include_in_total' => $validated['includeInTotal'] ?? $account->include_in_total,
        ]);
        $account->save();

        return $account;
    }
}
