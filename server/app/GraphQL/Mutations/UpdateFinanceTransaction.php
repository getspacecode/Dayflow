<?php

namespace App\GraphQL\Mutations;

use App\GraphQL\Mutations\Concerns\ValidatesFinanceTransaction;
use App\Models\FinanceTransaction;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateFinanceTransaction
{
    use ValidatesFinanceTransaction;

    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceTransaction
    {
        $transaction = FinanceTransaction::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $transaction) {
            throw new Error('Transaction not found.');
        }

        $data = $this->validateFinanceTransaction($args, $context);
        $transaction->fill($data);
        $transaction->save();

        return $transaction->load(['category', 'account', 'fromAccount', 'toAccount']);
    }
}
