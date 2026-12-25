<?php

namespace App\GraphQL\Mutations;

use App\Models\FinanceBill;
use App\Models\Reminder;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteFinanceBill
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $bill = FinanceBill::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $bill) {
            throw new Error('Bill not found.');
        }

        Reminder::withoutGlobalScopes()->where('bill_id', $bill->id)->delete();
        $bill->delete();

        return true;
    }
}
