<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            $table->string('youtrack_url')->nullable()->after('logo_path');
            $table->text('youtrack_token')->nullable()->after('youtrack_url');
        });
    }

    public function down(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            $table->dropColumn(['youtrack_url', 'youtrack_token']);
        });
    }
};
