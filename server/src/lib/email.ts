import { env } from '../config/env';

interface SendPasswordResetEmailParams {
  to: string;
  name: string;
  resetUrl: string;
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: SendPasswordResetEmailParams): Promise<void> {
  if (env.NODE_ENV !== 'production') {
    console.info(`[DEV Password Reset] ${to} -> ${resetUrl}`);
  }

  if (!env.RESEND_API_KEY || env.NODE_ENV === 'test') {
    return;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to,
      subject: 'Reset your SEIMS password',
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #171717; max-width: 520px;">
          <h2 style="color: #007bb8; margin-bottom: 8px;">SEIMS Password Reset</h2>
          <p>Hello ${name},</p>
          <p>We received a request to reset the password for your Debre Birhan University SEIMS account.</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="background-color: #007bb8; color: #ffffff; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: 600;">
              Reset Password
            </a>
          </p>
          <p style="font-size: 13px; color: #64748b;">
            This link expires in 30 minutes. If you did not request a password reset, you can safely ignore this email.
          </p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    if (env.NODE_ENV !== 'production') {
      console.warn(
        `[Resend Sandbox/Dev Warning] Failed to deliver email to ${to} (${response.status}): ${errorText}`
      );
      return;
    }
    throw new Error(`Failed to send password reset email (${response.status})`);
  }
}
