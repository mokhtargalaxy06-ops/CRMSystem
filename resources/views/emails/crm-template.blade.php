<p>Hello {{ $name }},</p>

@if ($template === 'welcome')
    <p>Thanks for connecting with our team. We are excited to learn more about your goals and help you evaluate the right next step.</p>
@elseif ($template === 'proposal')
    <p>Attached is the proposal summary we discussed. Reply with any questions and we will tune the details together.</p>
@else
    <p>Following up on our last conversation. Is there a good time this week to continue?</p>
@endif

<p>Best,<br>The CRM Team</p>
