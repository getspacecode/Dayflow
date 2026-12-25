<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceBudget;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteFinanceBudget
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $budget = FinanceBudget::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $budget) {
            throw new Error('Budget not found.');
        }

        $budget->delete();

        return true;
    }
}
