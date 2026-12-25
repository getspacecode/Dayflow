<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceAccount;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateFinanceAccount
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceAccount
    {
        $validated = Validator::make($args, [
            'name' => ['required', 'string', 'max:80'],
            'type' => ['sometimes', 'nullable', Rule::in(['card', 'savings', 'cash', 'credit'])],
            'startingBalance' => ['sometimes', 'nullable', 'numeric'],
            'color' => ['sometimes', 'nullable', 'string', 'max:9'],
            'currency' => ['sometimes', 'nullable', 'string', 'max:8'],
            'includeInTotal' => ['sometimes', 'boolean'],
        ])->validate();

        $account = new FinanceAccount([
            'name' => trim($validated['name']),
            'type' => $validated['type'] ?? 'card',
            'starting_balance' => (float) ($validated['startingBalance'] ?? 0),
            'color' => $validated['color'] ?? '#6366F1',
            'currency' => $validated['currency'] ?? 'EUR',
            'include_in_total' => $validated['includeInTotal'] ?? true,
        ]);
        $account->user()->associate($context->user());
        $account->save();

        return $account;
    }
}
