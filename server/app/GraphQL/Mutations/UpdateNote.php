<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Note;
use GraphQL\Error\Error;
use Illuminate\Support\Facades\Validator;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class UpdateNote
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): Note
    {
        $note = Note::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $note) {
            throw new Error('Note not found.');
        }

        $validated = Validator::make($args, [
            'title' => ['required', 'string', 'max:255'],
            'content' => ['nullable', 'string', 'max:100000'],
            'areaId' => ['nullable', 'integer'],
        ])->validate();

        $areaId = null;
        if (! empty($validated['areaId'])) {
            $area = Area::query()
                ->where('id', $validated['areaId'])
                ->where('user_id', $context->user()->id)
                ->first();
            if (! $area) {
                throw new Error('Area not found.');
            }
            $areaId = $area->id;
        }

        $note->fill([
            'title' => trim($validated['title']),
            'content' => $validated['content'] ?? '',
            'area_id' => $areaId,
        ]);
        $note->save();

        return $note;
    }
}
