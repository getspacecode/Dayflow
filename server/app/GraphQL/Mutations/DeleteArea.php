<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\Note;
use App\Models\Project;
use App\Models\Task;
use GraphQL\Error\Error;
use Nuwave\Lighthouse\Support\Contracts\GraphQLContext;

class DeleteArea
{
    public function __invoke(mixed $root, array $args, GraphQLContext $context): bool
    {
        $area = Area::query()
            ->where('id', $args['id'])
            ->where('user_id', $context->user()->id)
            ->first();

        if (! $area) {
            throw new Error('Area not found.');
        }

        Project::query()->where('area_id', $area->id)->delete();
        Task::query()->where('area_id', $area->id)->delete();
        Note::query()->where('area_id', $area->id)->update(['area_id' => null]);
        Habit::query()->where('area_id', $area->id)->update(['area_id' => null]);
        Goal::query()->where('area_id', $area->id)->update(['area_id' => null]);
        $area->delete();

        return true;
    }
}
