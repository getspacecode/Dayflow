<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  /**
   * Run the migrations.
   */
  public function up(): void
  {
    Schema::create('events', function (Blueprint $table) {
      $table->id();
      $table->string('title');
      $table->string('note');
      $table->date('date');
      $table->time('start_time');
      $table->time('end_time');
      $table->string('location');
      $table->integer('remember');
      $table->string('repeat');
      $table->foreignUuid('project_id')->constrained('projects')->cascadeOnDelete();
      $table->foreignId('area_id')->constrained('areas')->cascadeOnDelete();
      $table->string('notification_id');
      $table->timestamps();
    });
    Schema::create('events_attendees', function (Blueprint $table) {
      $table->id();
      $table->string('name');
      $table->foreignId('event_id')->constrained('events')->cascadeOnDelete();
      $table->timestamps();
    });
  }

  /**
   * Reverse the migrations.
   */
  public function down(): void
  {
    Schema::dropIfExists('events');
  }
};
