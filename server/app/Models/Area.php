<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Area extends Model
{
    protected $fillable = ['name', 'color', 'icon', 'user_id'];

    protected static function booted()
    {
        static::creating(function ($area) {
            if (is_null($area->user_id) && auth('sanctum')->check()) {
                $area->user_id = auth('sanctum')->id();
            }
        });

        static::addGlobalScope('user', function ($query) {
            // Only scope if there is an authenticated user
            if (auth('sanctum')->check()) {
                $query->where('user_id', auth('sanctum')->id());
            }
        });
    }
}
