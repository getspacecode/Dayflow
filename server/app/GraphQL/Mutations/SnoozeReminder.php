<?php

namespace App\GraphQL\Mutations;

use App\Models\Reminder;
use GraphQL\Error\Error;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class SnoozeReminder
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Reminder
    {
        $reminder = Reminder::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $reminder) {
            throw new Error('Reminder not found.');
        }

        $validated = Validator::make($args, [
            'until' => ['required', 'date'],
        ])->validate();

        $reminder->remind_at = Carbon::parse($validated['until']);
        $reminder->completed = false;
        $reminder->completed_at = null;
        $reminder->save();

        return $reminder->load('project');
    }
}
