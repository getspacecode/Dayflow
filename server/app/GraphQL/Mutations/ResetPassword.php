<?php

namespace App\GraphQL\Mutations;

use GraphQL\Error\Error;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class ResetPassword
{
    public function __invoke(mixed $root, array $args): string
    {
        $validated = Validator::make([
            'email' => $args['email'],
            'token' => $args['token'],
            'password' => $args['password'],
            'password_confirmation' => $args['passwordConfirmation'],
        ], [
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ])->validate();

        $status = Password::reset(
            [
                'email' => $validated['email'],
                'token' => $validated['token'],
                'password' => $validated['password'],
                'password_confirmation' => $validated['password_confirmation'],
            ],
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));

                $user->tokens()->delete();
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw new Error(__($status));
        }

        return __($status);
    }
}
