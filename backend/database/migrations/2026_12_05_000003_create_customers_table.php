<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->string('kundennummer');
            $table->string('name');
            $table->string('contact')->nullable();
            $table->text('notes')->nullable();
            $table->decimal('hourly_rate', 10, 2)->default(0);
            $table->json('tiered_rates')->nullable();
            $table->timestamps();

            $table->unique(['workspace_id', 'kundennummer']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
