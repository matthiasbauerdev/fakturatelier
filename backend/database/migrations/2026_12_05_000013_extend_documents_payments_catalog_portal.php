<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('offers', function (Blueprint $table) {
            $table->string('public_token', 64)->nullable()->unique()->after('status');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->date('due_date')->nullable()->after('date');
            $table->timestamp('paid_at')->nullable()->after('status');
            $table->foreignId('storno_of_id')->nullable()->after('offer_id')->constrained('invoices')->nullOnDelete();
            $table->string('storno_reason')->nullable()->after('storno_of_id');
        });

        Schema::create('invoice_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->decimal('amount', 12, 2);
            $table->string('note')->nullable();
            $table->timestamps();
        });

        Schema::create('catalog_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->string('description');
            $table->string('unit')->nullable();
            $table->decimal('unit_price', 12, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('text_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('content');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('text_templates');
        Schema::dropIfExists('catalog_items');
        Schema::dropIfExists('invoice_payments');

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropConstrainedForeignId('storno_of_id');
            $table->dropColumn(['due_date', 'paid_at', 'storno_reason']);
        });

        Schema::table('offers', function (Blueprint $table) {
            $table->dropColumn('public_token');
        });
    }
};
