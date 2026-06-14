import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/mailer';
import { updateJob } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { to, subject, body, jobId } = await req.json();

    if (!to || !subject || !body) {
      return NextResponse.json({ error: 'to, subject, and body are required.' }, { status: 400 });
    }

    const result = await sendEmail({ to, subject, body });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // Update job status to 'waiting' if jobId provided
    if (jobId) {
      updateJob(Number(jobId), {
        status: 'waiting',
        applied_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ success: true, messageId: result.messageId });
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message ?? 'Unknown error' }, { status: 500 });
  }
}
