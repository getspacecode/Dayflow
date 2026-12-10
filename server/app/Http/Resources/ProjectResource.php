<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'desc' => $this->desc,
            'color' => $this->color,
            'icon' => $this->icon,
            'status' => $this->status,

            'startAt' => $this->start_at,
            'dueAt' => $this->due_at,
            'completedAt' => $this->completed_at,

            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,

            'area' => [
                'id' => $this->area->id,
                'name' => $this->area->name,
                'color' => $this->area->color,
                'icon' => $this->area->icon,
            ],
        ];
    }
}
