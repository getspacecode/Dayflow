<?php

namespace App\GraphQL\Mutations;

use App\Models\Notification;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class MarkAllNotificationsRead
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        Notification::query()
            ->where('user_id', $context->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return true;
    }
}
