import { NextRequest, NextResponse } from 'next/server';
import { getAllJobs, createJob, getDashboardStats } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') ?? undefined;
    const role = searchParams.get('role') ?? undefined;
    const statsOnly = searchParams.get('stats') === 'true';

    if (statsOnly) {
      return NextResponse.json(getDashboardStats());
    }

    const jobs = getAllJobs({ status, role });
    return NextResponse.json(jobs);
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const job = createJob({
      raw_message: body.raw_message ?? '',
      role: body.role,
      company: body.company,
      recruiter_contact: body.recruiter_contact,
      skills_required: body.skills_required ?? [],
      match_score: body.match_score ?? 0,
      matched_skills: body.matched_skills ?? [],
      missing_skills: body.missing_skills ?? [],
      generated_email: body.generated_email,
      email_subject: body.email_subject,
    });
    return NextResponse.json(job, { status: 201 });
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
