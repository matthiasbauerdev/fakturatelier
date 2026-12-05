<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('counters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('year');
            $table->string('customer_code');
            $table->string('doc_type');
            $table->unsignedInteger('last_number')->default(0);
            $table->timestamps();

            $table->unique(['workspace_id', 'year', 'customer_code', 'doc_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('counters');
    }
};
