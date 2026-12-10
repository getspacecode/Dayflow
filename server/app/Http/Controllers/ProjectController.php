<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProjectResource;
use App\Models\Area;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{

    public function index(Request $request)
    {
        $projects = $request->user()
            ->projects()
            ->with('area:id,name,color,icon')
            ->get();

        return response()->json(
            ProjectResource::collection($projects)->resolve()
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'desc' => ['nullable', 'string'],
            'color' => ['required', 'string', 'max:255'],
            'icon' => ['required', 'string'],
            'status' => [
                'sometimes',
                Rule::in(['active', 'completed', 'paused']),
            ],
            'areaId' => [
                'required',
                'integer',
                Rule::exists('areas', 'id')->where(
                    fn($query) => $query->where(
                        'user_id',
                        $request->user()->id
                    )
                ),
            ],
            'dueAt' => ['nullable', 'date'],
        ]);

        $area = Area::findOrFail($validated['areaId']);

        $project = new Project([
            'title' => $validated['title'],
            'desc' => $validated['desc'] ?? null,
            'color' => $validated['color'],
            'icon' => $validated['icon'],
            'status' => $validated['status'] ?? 'active',
            'due_at' => $validated['dueAt'] ?? null,
        ]);

        $project->user()->associate($request->user());
        $project->area()->associate($area);

        $project->save();

        return response()->json($project, 201);
    }



    /**
     * Display the specified resource.
     */
    public function show(Project $project)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Project $project)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Project $project)
    {
        //
    }
}
