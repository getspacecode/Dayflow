<?php

namespace App\GraphQL\Mutations;

use App\Models\Reminder;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteReminder
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $reminder = Reminder::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $reminder) {
            throw new Error('Reminder not found.');
        }

        $reminder->delete();

        return true;
    }
}
