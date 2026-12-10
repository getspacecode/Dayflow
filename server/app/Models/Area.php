<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @mixin IdeHelperArea
 */
class Area extends Model
{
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
    protected static function booted()
    {
        static::creating(function ($area) {
            if (is_null($area->user_id) && auth('sanctum')->check()) {
                $area->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            if (auth('sanctum')->check()) {
                $query->where('user_id', auth('sanctum')->id());
            }
        });
    }
}
