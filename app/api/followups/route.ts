import { NextResponse } from 'next/server';
import { getFollowUpCandidates, updateJob } from '@/lib/db';
import { generateFollowUpEmail } from '@/lib/emailGenerator';

export async function GET() {
  try {
    const candidates = getFollowUpCandidates();

    const results = [];
    for (const job of candidates) {
      const skillsRequired = JSON.parse(job.skills_required || '[]') as string[];

      const emailResult = await generateFollowUpEmail(
        job.role ?? '',
        job.company ?? '',
        skillsRequired,
        job.recruiter_contact ?? '',
      );

      if (!emailResult.error) {
        // Store follow-up email in DB
        updateJob(job.id, {
          follow_up_email: `SUBJECT: ${emailResult.subject}\n\n${emailResult.body}`,
        });

        results.push({
          jobId: job.id,
          role: job.role,
          company: job.company,
          subject: emailResult.subject,
          body: emailResult.body,
        });
      }
    }

    return NextResponse.json({ followUps: results, count: results.length });
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { jobId } = await req.json();
    updateJob(Number(jobId), { follow_up_sent: true, status: 'waiting' });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
