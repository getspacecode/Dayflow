<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use GraphQL\Error\Error;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Validator;

class UpdateArea
{
    public function __invoke(mixed $root, array $args): Area
    {
        $area = Area::find($args['id']);

        if (! $area) {
            throw new Error('Area not found.');
        }

        $data = array_filter(
            Arr::only($args, ['name', 'color', 'icon']),
            fn ($value) => $value !== null
        );

        $validated = Validator::make($data, [
            'name' => 'sometimes|string|max:20',
            'color' => 'sometimes|string|max:10',
            'icon' => 'sometimes|string|max:30',
        ])->validate();

        $area->update($validated);

        return $area;
    }
}
