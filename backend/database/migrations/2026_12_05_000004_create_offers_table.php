<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->string('number');
            $table->date('date');
            $table->string('period')->nullable();
            $table->decimal('hourly_rate', 10, 2)->default(0);
            $table->decimal('hours', 8, 2)->default(0);
            $table->decimal('amount', 12, 2)->default(0);
            $table->string('status')->default('draft');
            $table->timestamps();

            $table->unique(['workspace_id', 'number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('offers');
    }
};
