<?php

namespace App\GraphQL\Mutations;

use GraphQL\Error\Error;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;

class ForgotPassword
{
    public function __invoke(mixed $root, array $args): string
    {
        $validated = Validator::make($args, [
            'email' => 'required|email',
        ])->validate();

        $status = Password::sendResetLink([
            'email' => $validated['email'],
        ]);

        if ($status !== Password::RESET_LINK_SENT) {
            throw new Error(__($status));
        }

        return __($status);
    }
}
