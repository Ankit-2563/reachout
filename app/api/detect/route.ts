import { NextRequest, NextResponse } from 'next/server';
import { detectAndExtractJob, scoreJobMatch } from '@/lib/emailGenerator';
import { isVectorStoreBuilt } from '@/lib/rag';

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();

    if (!message || typeof message !== 'string' || message.trim().length < 10) {
      return NextResponse.json({ error: 'Please provide a message to analyze.' }, { status: 400 });
    }

    // Detect job
    const detection = await detectAndExtractJob(message.trim());

    if (detection.error) {
      // Surface rate-limit or API errors clearly
      if (detection.error.includes('rate limited')) {
        return NextResponse.json({ error: detection.error, rateLimited: true }, { status: 429 });
      }
      if (detection.error.includes('API_KEY')) {
        return NextResponse.json({ error: detection.error, noKey: true }, { status: 401 });
      }
      return NextResponse.json({ error: detection.error }, { status: 500 });
    }

    if (!detection.isJob) {
      return NextResponse.json({ isJob: false });
    }

    // Score against resume if vector store is built
    let matchScore = 0;
    let matchedSkills: string[] = [];
    let missingSkills: string[] = [];

    if (isVectorStoreBuilt() && (detection.skillsRequired ?? []).length > 0) {
      const scoreResult = await scoreJobMatch(detection.skillsRequired ?? []);
      matchScore = scoreResult.matchScore;
      matchedSkills = scoreResult.matchedSkills;
      missingSkills = scoreResult.missingSkills;
    } else {
      missingSkills = detection.skillsRequired ?? [];
    }

    return NextResponse.json({
      isJob: true,
      role: detection.role,
      company: detection.company,
      recruiterContact: detection.recruiterContact,
      skillsRequired: detection.skillsRequired ?? [],
      confidence: detection.confidence,
      matchScore,
      matchedSkills,
      missingSkills,
      resumeIndexed: isVectorStoreBuilt(),
    });
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message ?? 'Unknown error' }, { status: 500 });
  }
}
