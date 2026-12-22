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
  console.info(`[Password Reset] ${name} <${to}> -> ${resetUrl}`);
}
