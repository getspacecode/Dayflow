<?php

namespace App\GraphQL\Mutations;

use App\Models\Notification;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteNotification
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $notification = Notification::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $notification) {
            throw new Error('Notification not found.');
        }

        $notification->delete();

        return true;
    }
}
