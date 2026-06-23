<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TemplatedCrmEmail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public object $recipientModel,
        public string $template,
        public string $subjectLine,
    ) {}

    public function build(): self
    {
        return $this->subject($this->subjectLine)
            ->view('emails.crm-template', [
                'name' => $this->recipientModel->name,
                'template' => $this->template,
            ]);
    }
}
