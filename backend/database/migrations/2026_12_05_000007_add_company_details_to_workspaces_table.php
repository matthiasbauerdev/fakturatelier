<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            $table->text('address')->nullable()->after('settings');
            $table->string('vat_id')->nullable()->after('address');
            $table->string('phone')->nullable()->after('vat_id');
            $table->string('email')->nullable()->after('phone');
            $table->string('logo_path')->nullable()->after('email');
        });
    }

    public function down(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            $table->dropColumn(['address', 'vat_id', 'phone', 'email', 'logo_path']);
        });
    }
};
