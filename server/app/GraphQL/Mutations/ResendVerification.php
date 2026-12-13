<?php

namespace App\GraphQL\Mutations;

use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class ResendVerification
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $context->user()->sendEmailVerificationNotification();

        return true;
    }
}
