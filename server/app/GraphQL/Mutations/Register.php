<?php

namespace App\GraphQL\Mutations;

use App\Models\User;
use App\Support\FinanceDefaults;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Validator;

class Register
{
    public function __invoke(mixed $root, array $args): array
    {
        $validated = Validator::make([
            'name' => $args['name'],
            'email' => $args['email'],
            'password' => $args['password'],
            'password_confirmation' => $args['passwordConfirmation'],
        ], [
            'name' => 'required|string|max:30',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ])->validate();

        $user = User::create($validated);

        if ($args['seedDefaults'] ?? true) {
            FinanceDefaults::seed($user);
        }

        event(new Registered($user));

        $token = $user->createToken('mobile')->plainTextToken;

        return [
            'token' => $token,
            'user' => $user,
        ];
    }
}
