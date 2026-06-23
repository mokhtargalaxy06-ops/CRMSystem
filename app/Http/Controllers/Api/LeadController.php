<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LeadRequest;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeadController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Lead::class);

        $leads = Lead::query()
            ->with(['company:id,name', 'owner:id,name'])
            ->search($request->string('search')->toString())
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->latest()
            ->paginate($request->integer('per_page', 15));

        return response()->json($leads);
    }

    public function store(LeadRequest $request): JsonResponse
    {
        $lead = Lead::create($request->validated() + ['owner_id' => $request->input('owner_id', $request->user()->id)]);
        $lead->activities()->create(['user_id' => $request->user()->id, 'type' => 'created', 'title' => 'Lead created']);

        return response()->json($lead->load(['company', 'owner']), 201);
    }

    public function show(Lead $lead): JsonResponse
    {
        $this->authorize('view', $lead);

        return response()->json($lead->load(['company', 'owner', 'notes.user', 'activities.user']));
    }

    public function update(LeadRequest $request, Lead $lead): JsonResponse
    {
        $this->authorize('update', $lead);
        $lead->update($request->validated());
        $lead->activities()->create(['user_id' => $request->user()->id, 'type' => 'updated', 'title' => 'Lead updated']);

        return response()->json($lead->load(['company', 'owner']));
    }

    public function destroy(Lead $lead): JsonResponse
    {
        $this->authorize('delete', $lead);
        $lead->delete();

        return response()->json(status: 204);
    }

    public function import(Request $request): JsonResponse
    {
        $this->authorize('create', Lead::class);
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:4096']]);

        $handle = fopen($request->file('file')->getRealPath(), 'r');
        $headers = array_map('strtolower', fgetcsv($handle) ?: []);
        $created = 0;

        while (($row = fgetcsv($handle)) !== false) {
            $data = array_combine($headers, $row) ?: [];
            Lead::create([
                'owner_id' => $request->user()->id,
                'first_name' => $data['first_name'] ?? $data['first name'] ?? 'Unknown',
                'last_name' => $data['last_name'] ?? $data['last name'] ?? 'Lead',
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
                'source' => $data['source'] ?? 'csv',
                'status' => $data['status'] ?? 'new',
                'score' => min(100, max(0, (int) ($data['score'] ?? 0))),
                'estimated_value' => (float) ($data['estimated_value'] ?? $data['value'] ?? 0),
            ]);
            $created++;
        }

        fclose($handle);

        return response()->json(['created' => $created]);
    }
}
