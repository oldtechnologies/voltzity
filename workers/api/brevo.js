/**
 * Brevo HTTP API transactional email helper for 6-digit OTP verification.
 */

const BREVO_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Sends a 6-digit email verification OTP via Brevo HTTP API.
 * Reads `env.BREVO_API_KEY` and `env.BREVO_SENDER_EMAIL` (defaults to `noreply@voltzity.com`).
 */
export async function sendVerificationOtpEmail(env, toEmail, toName, code) {
  const apiKey = env.BREVO_API_KEY;
  if (!apiKey) {
    return { sent: false, error: 'BREVO_API_KEY runtime secret is not configured.' };
  }

  const senderEmail = env.BREVO_SENDER_EMAIL || 'noreply@voltzity.com';
  const safeName = escapeHtml(toName || 'there');
  const safeCode = escapeHtml(code);

  const htmlContent = `
<!DOCTYPE html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #09090b; color: #f4f4f5; padding: 32px;">
    <div style="max-width: 440px; margin: 0 auto; background: #18181b; border: 1px solid #27272a; border-radius: 14px; padding: 28px;">
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #fafafa;">Verify your Voltzity email</h2>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #a1a1aa;">
        Hi ${safeName}, enter this 6-digit code in the Voltzity app to verify your email address. It expires in 10 minutes.
      </p>
      <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 16px; background: #09090b; border: 1px solid #3f3f46; border-radius: 10px; color: #fafafa;">
        ${safeCode}
      </div>
      <p style="margin: 20px 0 0; font-size: 12px; color: #71717a;">
        If you didn't request this, you can ignore this email. Questions? Reply to support@voltzity.com.
      </p>
    </div>
  </body>
</html>`.trim();

  const payload = {
    sender: { name: 'Voltzity', email: senderEmail },
    to: [{ email: toEmail, name: toName || toEmail }],
    replyTo: { email: 'support@voltzity.com', name: 'Voltzity Support' },
    subject: `${code} is your Voltzity verification code`,
    htmlContent,
    textContent: `Your Voltzity verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not request it, ignore this email.`,
  };

  try {
    const res = await fetch(BREVO_EMAIL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { sent: false, error: `Brevo HTTP ${res.status}: ${errText.slice(0, 160)}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: `Brevo network error: ${String(err).slice(0, 160)}` };
  }
}
