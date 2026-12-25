<?php

namespace App\GraphQL\Mutations;

use App\GraphQL\Mutations\Concerns\ValidatesFinanceTransaction;
use App\Models\FinanceTransaction;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class CreateFinanceTransaction
{
    use ValidatesFinanceTransaction;

    public function __invoke(mixed $root, array $args, GraphQLContext $context): FinanceTransaction
    {
        $data = $this->validateFinanceTransaction($args, $context);

        $transaction = new FinanceTransaction($data);
        $transaction->user()->associate($context->user());
        $transaction->save();

        return $transaction->load(['category', 'account', 'fromAccount', 'toAccount']);
    }
}
