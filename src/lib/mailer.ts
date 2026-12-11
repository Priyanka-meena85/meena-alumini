interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendEmailResult {
  sent: boolean;
  reason?: string;
  id?: string;
}

export function isMailerConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const recipient = input.to.trim();

  if (!apiKey || !recipient || !recipient.includes("@")) {
    return { sent: false, reason: apiKey ? "invalid_recipient" : "mailer_not_configured" };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "GT ECA Meena Association <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject: input.subject,
        text: input.text,
        html:
          input.html ||
          `<div style="font-family:Inter,Arial,sans-serif;color:#142157;padding:20px;border:1px solid #C89B3C;border-radius:10px;background:#FFFFFF;">
            <p style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#A67B22;font-weight:700;margin:0 0 8px;">GT ECA Meena Educational &amp; Welfare Association</p>
            <h2 style="margin:0 0 12px;font-size:20px;color:#142157;">${input.subject}</h2>
            <p style="font-size:14px;line-height:1.6;color:#142157;white-space:pre-line;">${input.text}</p>
          </div>`,
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: `resend_http_${res.status}` };
    }

    const data = (await res.json()) as { id?: string };
    return { sent: true, id: data.id };
  } catch {
    return { sent: false, reason: "network_error" };
  }
}
