<?php

namespace App\GraphQL\Mutations;

use App\Models\Notification;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class MarkNotificationRead
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Notification
    {
        $notification = Notification::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $notification) {
            throw new Error('Notification not found.');
        }

        if ($notification->read_at === null) {
            $notification->read_at = now();
            $notification->save();
        }

        return $notification;
    }
}
