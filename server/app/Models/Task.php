<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

class Task extends Model
{
    use HasUuids, SoftDeletes;
    protected $hidden = ['user_id'];
    protected $fillable = [
        'title',
        'note',
        'due_at',
        'priority',
        'reminder',
        'repeat',
        'completed',
        'notification_id',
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
        ];
    }

    protected static function booted()
    {
        static::creating(function ($task) {
            if (is_null($task->user_id) && auth('sanctum')->check()) {
                $task->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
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
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
    public function getDueAtAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->toIso8601String();
    }
}
