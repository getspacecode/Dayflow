<?php

namespace App\Http\Controllers;

use App\Models\Area;
use Illuminate\Http\Request;

class AreaController extends Controller
{
    public function index(Request $req)
    {
        return $req->user()->areas()->get();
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
        return $area;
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
