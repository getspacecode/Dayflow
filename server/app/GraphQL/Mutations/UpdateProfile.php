<?php

namespace App\GraphQL\Mutations;

use App\Models\User;
use GraphQL\Error\Error;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateProfile
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): User
    {
        $user = $context->user();

        $validated = Validator::make($args, [
            'name' => ['required', 'string', 'max:30'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'profilePhotoBase64' => ['nullable', 'string'],
            'profilePhotoMimeType' => [
                'nullable',
                'string',
                Rule::in(['image/jpeg', 'image/png', 'image/webp']),
            ],
        ])->validate();

        $email = strtolower(trim($validated['email']));
        $emailChanged = $email !== strtolower($user->email);

        $user->name = trim($validated['name']);
        $user->email = $email;
        if ($emailChanged) {
            $user->email_verified_at = null;
        }

        if (! empty($validated['profilePhotoBase64'])) {
            $mime = $validated['profilePhotoMimeType'] ?? 'image/jpeg';
            $extension = match ($mime) {
                'image/png' => 'png',
                'image/webp' => 'webp',
                default => 'jpg',
            };
            $encoded = preg_replace('/^data:image\/[a-zA-Z0-9.+-]+;base64,/', '', $validated['profilePhotoBase64']);
            $binary = base64_decode((string) $encoded, true);

            if ($binary === false) {
                throw new Error('Invalid profile photo.');
            }

            if (strlen($binary) > 5 * 1024 * 1024) {
                throw new Error('Profile photo must be smaller than 5 MB.');
            }

            $path = 'profile-photos/'.$user->id.'-'.Str::uuid().'.'.$extension;
            Storage::disk('s3')->put($path, $binary, ['visibility' => 'public']);
            $user->profile_photo_path = $path;
        }

        $user->save();

        if ($emailChanged) {
            event(new Registered($user));
        }

        return $user->fresh();
    }
}
