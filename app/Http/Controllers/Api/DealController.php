<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DealRequest;
use App\Models\Deal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DealController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Deal::class);

        $query = Deal::query()
            ->with(['company:id,name', 'contact:id,first_name,last_name', 'owner:id,name'])
            ->search($request->string('search')->toString())
            ->when($request->filled('stage'), fn ($q) => $q->where('stage', $request->string('stage')))
            ->latest();

        if ($request->boolean('kanban')) {
            return response()->json([
                'stages' => collect(Deal::STAGES)->mapWithKeys(fn ($stage) => [
                    $stage => (clone $query)->where('stage', $stage)->get(),
                ]),
            ]);
        }

        return response()->json($query->paginate($request->integer('per_page', 20)));
    }

    public function store(DealRequest $request): JsonResponse
    {
        $deal = Deal::create($request->validated() + ['owner_id' => $request->input('owner_id', $request->user()->id)]);

        return response()->json($deal->load(['company', 'contact', 'owner']), 201);
    }

    public function update(DealRequest $request, Deal $deal): JsonResponse
    {
        $this->authorize('update', $deal);
        $deal->update($request->validated() + [
            'closed_at' => str_starts_with((string) $request->input('stage'), 'closed_') ? now() : null,
        ]);

        return response()->json($deal->load(['company', 'contact', 'owner']));
    }

    public function move(Request $request, Deal $deal): JsonResponse
    {
        $this->authorize('update', $deal);
        $data = $request->validate(['stage' => ['required', Rule::in(Deal::STAGES)]]);

        $deal->update([
            'stage' => $data['stage'],
            'closed_at' => str_starts_with($data['stage'], 'closed_') ? now() : null,
        ]);

        return response()->json($deal->fresh()->load(['company', 'contact', 'owner']));
    }

    public function destroy(Deal $deal): JsonResponse
    {
        $this->authorize('delete', $deal);
        $deal->delete();

        return response()->json(status: 204);
    }
}
