<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('document_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('applies_to')->default('both');
            $table->boolean('is_default')->default(false);
            $table->json('fields')->nullable();
            $table->json('layout')->nullable();
            $table->string('logo_path')->nullable();
            $table->string('header_image_path')->nullable();
            $table->string('footer_image_path')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('document_templates');
    }
};
