<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @mixin IdeHelperArea
 */
class Area extends Model
{
    use HasUuids, SoftDeletes;
    protected $fillable = ['name', 'color', 'icon'];
    protected $hidden = ['user_id'];
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function openTasks(): HasMany
    {
        return $this->tasks()->where('completed', false);
    }

    public function unprojectedTasks(): HasMany
    {
        return $this->hasMany(Task::class)->whereNull('project_id');
    }

    public function notes(): HasMany
    {
        return $this->hasMany(Note::class);
    }
    protected static function booted()
    {
        static::creating(function ($area) {
            if (is_null($area->user_id) && auth('sanctum')->check()) {
                $area->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                // Explicit ::uuid cast: the pooler may reuse a prepared statement
                // planned when user_id was still a text column.
                $query->whereRaw('user_id = ?::uuid', [auth('sanctum')->id()]);
            }
        });
    }
}
