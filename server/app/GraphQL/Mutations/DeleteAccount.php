<?php

namespace App\GraphQL\Mutations;

use GraphQL\Error\Error;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;
use Throwable;

class DeleteAccount
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $user = $context->user();

        if (! Hash::check((string) $args['password'], $user->password)) {
            throw new Error('Incorrect password.');
        }

        $photoPath = $user->profile_photo_path;

        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
            $user->delete();
        });

        if ($photoPath) {
            try {
                Storage::disk('s3')->delete($photoPath);
            } catch (Throwable $exception) {
                report($exception);
            }
        }

        return true;
    }
}
