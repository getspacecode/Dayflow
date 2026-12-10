<?php

namespace App\Http\Controllers;

use App\Models\Area;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\Request;

class AreaController extends Controller
{
    public function index(Request $req)
    {
        $areas = $req->user()->areas()
            ->withCount([
                'projects',
                'tasks as open_items_count' => fn ($q) => $q->where('completed', false),
            ])
            ->with('projects:id,area_id,title,color')
            ->get();

        return response()->json(
            $areas->map(fn (Area $area) => [
                'id' => $area->id,
                'name' => $area->name,
                'color' => $area->color,
                'icon' => $area->icon,
                'projectsCount' => $area->projects_count,
                'openItemsCount' => $area->open_items_count,
                'projects' => $area->projects->map(fn (Project $project) => [
                    'id' => $project->id,
                    'title' => $project->title,
                    'color' => $project->color,
                ])->values(),
            ])->values()
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'  => 'required|string|max:20',
            'color' => 'required|string|max:10',
            'icon'  => 'required|string|max:30',
        ]);
        $area = Area::create($validated);
        return response()->json($area, 201);
    }

    public function show(Area $area)
    {
        $area->loadCount([
            'projects',
            'tasks as open_items_count' => fn ($q) => $q->where('completed', false),
        ]);

        $area->load([
            'projects' => fn ($q) => $q->withCount([
                'tasks',
                'tasks as done_count' => fn ($q2) => $q2->where('completed', true),
            ]),
            'tasks' => fn ($q) => $q->whereNull('project_id'),
        ]);

        return response()->json([
            'id' => $area->id,
            'name' => $area->name,
            'color' => $area->color,
            'icon' => $area->icon,
            'projectsCount' => $area->projects_count,
            'openItemsCount' => $area->open_items_count,
            'projects' => $area->projects->map(fn (Project $project) => [
                'id' => $project->id,
                'title' => $project->title,
                'color' => $project->color,
                'areaName' => $area->name,
                'done' => $project->done_count,
                'total' => $project->tasks_count,
            ])->values(),
            'tasks' => $area->tasks->map(fn (Task $task) => [
                'id' => $task->id,
                'title' => $task->title,
                'dueAt' => $task->due_at,
                'completed' => $task->completed,
            ])->values(),
        ]);
    }

    public function update(Request $request, Area $area)
    {
        $validated = $request->validate([
            'name'  => 'sometimes|string|max:20',
            'color' => 'sometimes|string|max:10',
            'icon'  => 'sometimes|string|max:30',
        ]);

        $area->update($validated);

        return $area;
    }

    public function destroy(Area $area)
    {
        $area->delete();

        return response()->noContent();
    }

    public function count(Request $request)
    {
        return response()->json([
            'count' => $request->user()->areas()->count()
        ]);
    }
}
