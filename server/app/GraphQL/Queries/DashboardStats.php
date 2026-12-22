<?php

namespace App\GraphQL\Queries;

use Illuminate\Support\Facades\Auth;

class DashboardStats
{
    public function __invoke($_, array $args): array
    {
        $user = Auth::user();

        return [
            'areasCount' => $user->areas()->count(),
            'projectsCount' => $user->projects()->count(),
            'tagsCount' => $user->tags()->count(),
            'goalsCount' => $user->goals()->count(),
        ];
    }
}
