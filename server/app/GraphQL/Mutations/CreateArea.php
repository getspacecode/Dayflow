<?php

namespace App\GraphQL\Mutations;

use App\Models\Area;
use Illuminate\Support\Facades\Validator;

class CreateArea
{
    public function __invoke(mixed $root, array $args): Area
    {
        $validated = Validator::make($args, [
            'name' => 'required|string|max:20',
            'color' => 'required|string|max:10',
            'icon' => 'required|string|max:30',
        ])->validate();

        return Area::create($validated);
    }
}
