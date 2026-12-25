<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceAccount;
use App\Models\FinanceBill;
use App\Models\FinanceTransaction;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteFinanceAccount
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $account = FinanceAccount::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $account) {
            throw new Error('Account not found.');
        }

        $hasTransactions = FinanceTransaction::query()
            ->where('account_id', $account->id)
            ->orWhere('from_account_id', $account->id)
            ->orWhere('to_account_id', $account->id)
            ->exists();
        if ($hasTransactions) {
            throw new Error('This account has transactions. Delete those transactions first.');
        }

        if (FinanceBill::query()->where('account_id', $account->id)->exists()) {
            throw new Error('This account is used by a bill. Move the bill first.');
        }

        $account->delete();

        return true;
    }
}
