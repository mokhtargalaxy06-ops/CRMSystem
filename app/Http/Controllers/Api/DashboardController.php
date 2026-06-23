<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Deal;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Lead::class);

        $from = $request->date('from', now()->subDays(30));
        $to = $request->date('to', now());
        $leadQuery = Lead::whereBetween('created_at', [$from->startOfDay(), $to->endOfDay()]);
        $dealQuery = Deal::whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()]);
        $totalLeads = (clone $leadQuery)->count();
        $converted = (clone $leadQuery)
            ->where(fn ($query) => $query->whereNotNull('converted_at')->orWhere('status', 'converted'))
            ->count();

        return response()->json([
            'metrics' => [
                'total_leads' => $totalLeads,
                'conversion_rate' => $totalLeads ? round(($converted / $totalLeads) * 100, 1) : 0,
                'pipeline_value' => (float) (clone $dealQuery)->whereNotIn('stage', ['closed_lost'])->sum('value'),
                'revenue_forecast' => (float) (clone $dealQuery)->whereNotIn('stage', ['closed_lost'])->get()->sum(fn (Deal $deal) => $deal->value * ($deal->probability / 100)),
            ],
            'lead_statuses' => (clone $leadQuery)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status'),
            'pipeline' => collect(Deal::STAGES)->map(fn ($stage) => [
                'stage' => $stage,
                'value' => (float) (clone $dealQuery)->where('stage', $stage)->sum('value'),
            ]),
        ]);
    }
}
