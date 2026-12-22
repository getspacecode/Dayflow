<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class HabitCheckin extends Model
{
    protected $fillable = ['date'];

    public function habit(): BelongsTo
    {
        return $this->belongsTo(Habit::class);
    }

    public function getDateAttribute($value): ?string
    {
        return $value === null ? null : Carbon::parse($value)->format('Y-m-d');
    }
}
