<?php

namespace App\GraphQL\Mutations;

use App\Models\Project;
use Error;

class DeleteProject
{
    public function __invoke(mixed $root, array $args)
    {
        $id = $args['id'];
        $project = Project::find($id);
        if (! $project) {
            throw new Error("That project doesnt exists");
        }
        $project->delete();
        return true;
    }
}
