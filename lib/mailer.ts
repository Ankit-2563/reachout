import nodemailer, { Transporter } from 'nodemailer';

export interface SendEmailInput {
  to: string;
  subject: string;
  body: string;
}

export interface SendEmailResult {
  success: true;
  messageId: string;
}

export interface SendEmailError {
  success: false;
  error: string;
}

export type SendResult = SendEmailResult | SendEmailError;

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error('Gmail credentials not configured. Go to Settings to add GMAIL_USER and GMAIL_APP_PASSWORD.');
  }

  cachedTransporter = nodemailer.createTransport({
    service: 'gmail',
    pool: true, // Use SMTP connection pooling to keep connections open and speed up delivery
    maxConnections: 5,
    maxMessages: 100,
    auth: { user, pass },
  });

  return cachedTransporter;
}

export async function sendEmail(input: SendEmailInput): Promise<SendResult> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    return {
      success: false,
      error: 'Gmail credentials not configured. Go to Settings → Gmail section.',
    };
  }

  try {
    const transporter = getTransporter();
    const plainTextBody = input.body.replace(
      /<a\s+href="([^"]+)">([^<]+)<\/a>/gi,
      '$2 ($1)'
    );

    const info = await transporter.sendMail({
      from: `${process.env.MY_NAME || 'Job Applicant'} <${user}>`,
      to: input.to,
      subject: input.subject,
      text: plainTextBody,
      html: input.body.replace(/\n/g, '<br>'),
    });

    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const e = err as Error & { code?: string; responseCode?: number };

    let message = e.message ?? 'Failed to send email.';

    if (e.code === 'EAUTH' || e.responseCode === 535) {
      message = 'Gmail authentication failed. Check your GMAIL_APP_PASSWORD in Settings. Make sure you are using an App Password, not your regular Gmail password.';
    } else if (e.code === 'ECONNREFUSED') {
      message = 'Could not connect to Gmail SMTP. Check your internet connection.';
    }

    return { success: false, error: message };
  }
}

export async function verifyGmailConfig(): Promise<{ ok: boolean; error?: string }> {
  try {
    const transporter = getTransporter();
    await transporter.verify();
    return { ok: true };
  } catch (err: unknown) {
    const e = err as Error;
    return { ok: false, error: e.message };
  }
}

