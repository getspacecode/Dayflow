<?php

namespace App\Http\Controllers;

use App\Models\Area;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TasksController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:255'],
            'dueAt' => ['required', 'date'],
            'priority' => ['sometimes', 'integer', 'between:0,3'],
            'projectId' => [
                'nullable',
                'uuid',
                Rule::exists('projects', 'id')->where(
                    fn ($query) => $query->where(
                        'user_id',
                        $request->user()->id
                    )
                ),
            ],
            'areaId' => [
                'required_without:projectId',
                'nullable',
                'integer',
                Rule::exists('areas', 'id')->where(
                    fn ($query) => $query->where(
                        'user_id',
                        $request->user()->id
                    )
                ),
            ],
            'reminder' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'repeat' => [
                'sometimes',
                'nullable',
                Rule::in([
                    'never',
                    'daily',
                    'weekly',
                    'biweekly',
                    'monthly',
                    'yearly',
                ]),
            ],
            'completed' => ['sometimes', 'boolean'],
            'tags' => ['sometimes', 'array'],
            'tags.*' => [
                'integer',
                Rule::exists('tags', 'id')->where(
                    fn ($query) => $query->where(
                        'user_id',
                        $request->user()->id
                    )
                ),
            ],
        ]);

        try {
            $project = null;
            $areaId = $validated['areaId'] ?? null;

            if (!empty($validated['projectId'])) {
                $project = Project::findOrFail($validated['projectId']);
                $areaId = $project->area_id;
            }

            $area = Area::findOrFail($areaId);

            $task = new Task([
                'title' => $validated['title'],
                'note' => $validated['note'] ?? null,
                'due_at' => $validated['dueAt'],
                'priority' => $validated['priority'] ?? 0,
                'reminder' => $validated['reminder'] ?? 0,
                'repeat' => $validated['repeat'] ?? 'never',
                'completed' => $validated['completed'] ?? false,
            ]);

            $task->area()->associate($area);

            if ($project !== null) {
                $task->project()->associate($project);
            }

            $task->save();

            if (!empty($validated['tags'])) {
                $task->tags()->sync($validated['tags']);
            }

            return response()->json($task->load(['tags', 'area']), 201);
        } catch (ModelNotFoundException) {
            return response()->json(
                ['message' => 'Project or area not found.'],
                404
            );
        } catch (\Throwable $e) {
            report($e);

            return response()->json(
                ['message' => 'Failed to create task.'],
                500
            );
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
