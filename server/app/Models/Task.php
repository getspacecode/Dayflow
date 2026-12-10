<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Task extends Model
{
    protected $fillable = [
        'title',
        'note',
        'due_at',
        'priority',
        'reminder',
        'repeat',
        'completed',
        'project_id',
        'area_id',
    ];

    protected function casts(): array
    {
        return [
            'due_at' => 'datetime',
            'completed' => 'boolean',
            'priority' => 'integer',
            'reminder' => 'integer',
            'area_id' => 'integer',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function area(): BelongsTo
    {
        return $this->belongsTo(Area::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class, 'tag_task', 'task_id', 'tags_id');
    }
}
