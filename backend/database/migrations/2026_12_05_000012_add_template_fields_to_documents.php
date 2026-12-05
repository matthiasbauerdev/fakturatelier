<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('offers', function (Blueprint $table) {
            $table->unsignedBigInteger('document_template_id')->nullable()->index();
            $table->json('custom_fields')->nullable();
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->unsignedBigInteger('document_template_id')->nullable()->index();
            $table->json('custom_fields')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('offers', function (Blueprint $table) {
            $table->dropIndex(['document_template_id']);
            $table->dropColumn(['document_template_id', 'custom_fields']);
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropIndex(['document_template_id']);
            $table->dropColumn(['document_template_id', 'custom_fields']);
        });
    }
};
