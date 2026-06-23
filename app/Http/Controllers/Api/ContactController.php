<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactRequest;
use App\Models\Contact;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContactController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Contact::class);

        return response()->json(Contact::query()
            ->with(['company:id,name', 'lead:id,first_name,last_name', 'owner:id,name'])
            ->search($request->string('search')->toString())
            ->latest()
            ->paginate($request->integer('per_page', 15)));
    }

    public function store(ContactRequest $request): JsonResponse
    {
        $contact = Contact::create($request->validated() + ['owner_id' => $request->input('owner_id', $request->user()->id)]);
        $contact->activities()->create(['user_id' => $request->user()->id, 'type' => 'created', 'title' => 'Contact created']);

        return response()->json($contact->load(['company', 'lead', 'owner']), 201);
    }

    public function show(Contact $contact): JsonResponse
    {
        $this->authorize('view', $contact);

        return response()->json($contact->load(['company', 'lead', 'owner', 'notes.user', 'activities.user']));
    }

    public function update(ContactRequest $request, Contact $contact): JsonResponse
    {
        $this->authorize('update', $contact);
        $contact->update($request->validated());
        $contact->activities()->create(['user_id' => $request->user()->id, 'type' => 'updated', 'title' => 'Contact updated']);

        return response()->json($contact->load(['company', 'lead', 'owner']));
    }

    public function destroy(Contact $contact): JsonResponse
    {
        $this->authorize('delete', $contact);
        $contact->delete();

        return response()->json(status: 204);
    }
}
