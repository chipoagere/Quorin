// Minimal email sender via the Resend REST API (no SDK dependency). Degrades
// gracefully: if RESEND_API_KEY / EMAIL_FROM aren't set, sendEmail is a no-op
// that reports { sent: false } so callers can fall back to a copyable link.

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export type SendEmailResult = { sent: boolean; error?: string };

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<SendEmailResult> {
  if (!emailConfigured()) return { sent: false, error: "Email not configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return { sent: false, error: `Resend ${res.status}: ${detail.slice(0, 200)}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "send failed" };
  }
}

// Simple branded invite email body.
export function inviteEmailHtml(orgName: string, joinUrl: string): string {
  return `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto">
      <h2 style="color:#6d28d9">You've been invited to ${orgName} on Quorin</h2>
      <p>An admin invited you to join <strong>${orgName}</strong> on Quorin, the lab
      compliance monitor. Click below to set your password and get started.</p>
      <p style="margin:24px 0">
        <a href="${joinUrl}" style="background:#6d28d9;color:#fff;padding:12px 20px;
        border-radius:8px;text-decoration:none;font-weight:600">Accept invite</a>
      </p>
      <p style="color:#64748b;font-size:13px">Or paste this link into your browser:<br>${joinUrl}</p>
      <p style="color:#94a3b8;font-size:12px">This invite expires in 7 days.</p>
    </div>`;
}
