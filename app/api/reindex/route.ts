import { NextRequest, NextResponse } from 'next/server';
import { buildVectorStore, isVectorStoreBuilt } from '@/lib/rag';
import { writeFile } from 'fs/promises';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') ?? '';

    // Handle PDF upload
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('resume') as File | null;

      if (!file) {
        return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
      }

      if (!file.name.endsWith('.pdf')) {
        return NextResponse.json({ error: 'Only PDF files are accepted.' }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const resumePath = path.join(process.cwd(), 'data', 'resume.pdf');

      await writeFile(resumePath, buffer);
    }

    // Run indexing
    const result = await buildVectorStore();

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      chunksIndexed: result.chunksIndexed,
      message: `Resume indexed successfully. ${result.chunksIndexed} chunks stored.`,
    });
  } catch (err: unknown) {
    const e = err as Error;
    return NextResponse.json({ error: e.message ?? 'Indexing failed.' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ indexed: isVectorStoreBuilt() });
}
