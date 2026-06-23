<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\TemplatedCrmEmail;
use App\Models\Contact;
use App\Models\EmailEvent;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class EmailController extends Controller
{
    public function send(Request $request): JsonResponse
    {
        $request->user()->can('crm.manage') || abort(403);
        $data = $request->validate([
            'type' => ['required', Rule::in(['lead', 'contact'])],
            'id' => ['required', 'integer'],
            'template' => ['required', Rule::in(['welcome', 'follow_up', 'proposal'])],
            'subject' => ['required', 'string', 'max:190'],
        ]);

        $model = $data['type'] === 'lead' ? Lead::findOrFail($data['id']) : Contact::findOrFail($data['id']);
        abort_if(! $model->email, 422, 'Recipient has no email address.');

        Mail::to($model->email)->send(new TemplatedCrmEmail($model, $data['template'], $data['subject']));

        $event = $model->emailEvents()->create([
            'user_id' => $request->user()->id,
            'template' => $data['template'],
            'recipient' => $model->email,
            'subject' => $data['subject'],
            'sent_at' => now(),
        ]);

        return response()->json($event, 201);
    }

    public function opened(EmailEvent $event): JsonResponse
    {
        $event->update(['opened_at' => now()]);

        return response()->json(['tracked' => true]);
    }
}
