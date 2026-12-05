<?php

namespace App\Http\Controllers;

use App\Models\Area;
use Illuminate\Http\Request;

class AreaController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|max:20',
            'color' => 'required|max:10',
            'icon' => 'required|max:30',
            'userId' => 'required'
        ]);

        $area = Area::create($validated);
        return response()->json([
            'message' => 'Created area',
            'area' => $area
        ]);
    }
}
