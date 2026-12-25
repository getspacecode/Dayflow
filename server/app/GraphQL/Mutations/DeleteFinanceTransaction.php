<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceTransaction;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteFinanceTransaction
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $transaction = FinanceTransaction::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $transaction) {
            throw new Error('Transaction not found.');
        }

        $transaction->delete();

        return true;
    }
}
