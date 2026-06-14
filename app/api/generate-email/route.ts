import { NextRequest, NextResponse } from 'next/server';
import { generateApplicationEmail } from '@/lib/emailGenerator';

export async function POST(req: NextRequest) {
  try {
    const { role, company, skillsRequired, recruiterContact, myName, myPortfolio } = await req.json();

    if (!role || !company) {
      return NextResponse.json({ error: 'role and company are required.' }, { status: 400 });
    }

    const result = await generateApplicationEmail({
      role,
      company,
      skillsRequired: Array.isArray(skillsRequired) ? skillsRequired : [],
      recruiterContact: recruiterContact ?? '',
      myName,
      myPortfolio,
    });

    if (result.error) {
      if (result.error.includes('rate limited')) {
        return NextResponse.json({ error: result.error, rateLimited: true }, { status: 429 });
      }
      if (result.error.includes('not indexed')) {
        return NextResponse.json({ error: result.error, notIndexed: true }, { status: 422 });
      }
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({ subject: result.subject, body: result.body });
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message ?? 'Unknown error' }, { status: 500 });
  }
}
