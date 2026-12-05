<?php

namespace App\Services;

use App\Models\Workspace;
use Illuminate\Support\Facades\Http;

class YouTrackService
{
    public function __construct(private Workspace $workspace) {}

    public function tickets(string $query = '', int $top = 50): array
    {
        $baseUrl = rtrim((string) $this->workspace->youtrack_url, '/');
        $token = $this->workspace->youtrack_token;

        abort_unless($baseUrl !== '' && $token, 422, 'YouTrack-Zugangsdaten fehlen. Bitte in den Einstellungen hinterlegen.');

        $params = [
            'query' => $query,
            'fields' => 'id,idReadable,summary,spentTime',
            '$top' => $top,
        ];

        $response = Http::withToken($token)
            ->acceptJson()
            ->timeout(30)
            ->get("{$baseUrl}/api/issues", $params);

        if ($response->failed()) {
            throw new \RuntimeException('YouTrack-API-Fehler: ' . $response->body());
        }

        return collect($response->json())->map(function ($issue) {
            $spentMs = (float) ($issue['spentTime'] ?? 0);
            $hours = $spentMs > 0 ? round($spentMs / 3600000, 2) : 0;

            return [
                'id' => $issue['id'],
                'idReadable' => $issue['idReadable'],
                'summary' => $issue['summary'],
                'spentTimeHours' => $hours,
            ];
        })->values()->all();
    }
}
