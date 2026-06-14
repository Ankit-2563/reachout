import fs from 'fs';
import path from 'path';
import { embed } from './nvidia';

const VECTORS_PATH = path.join(process.cwd(), 'data', 'vectors.json');
const RESUME_PDF_PATH = path.join(process.cwd(), 'data', 'resume.pdf');
const CHUNK_SIZE = 200;   // tokens (approx words)
const CHUNK_OVERLAP = 50;

export interface Chunk {
  text: string;
  embedding: number[];
  index: number;
}

// ─── Chunking ─────────────────────────────────────────────────────────────────

/** Split text into overlapping token-approximate chunks (1 token ≈ 1 word for English) */
export function chunkText(text: string, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP): string[] {
  // Normalize whitespace
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const chunks: string[] = [];

  let start = 0;
  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);
    const chunk = words.slice(start, end).join(' ');
    if (chunk.trim().length > 20) {  // skip tiny tail chunks
      chunks.push(chunk);
    }
    if (end >= words.length) break;
    start += chunkSize - overlap;
  }
  return chunks;
}

// ─── PDF Extraction ───────────────────────────────────────────────────────────

export async function extractPdfText(pdfPath: string): Promise<string> {
  if (!fs.existsSync(pdfPath)) {
    throw new Error(`Resume PDF not found at ${pdfPath}. Upload your resume in Settings.`);
  }
  const buffer = fs.readFileSync(pdfPath);
  // pdf-parse v2: PDFParse class with data in constructor, getText() for text extraction
  const { PDFParse } = await import('pdf-parse');
  const uint8 = new Uint8Array(buffer);
  const parser = new PDFParse({ data: uint8 });
  const result = await parser.getText();
  return result.text;
}

// ─── Vector Store ─────────────────────────────────────────────────────────────

export function isVectorStoreBuilt(): boolean {
  if (!fs.existsSync(VECTORS_PATH)) return false;
  try {
    const data = JSON.parse(fs.readFileSync(VECTORS_PATH, 'utf-8'));
    return Array.isArray(data) && data.length > 0;
  } catch {
    return false;
  }
}

export function loadVectorStore(): Chunk[] {
  if (!fs.existsSync(VECTORS_PATH)) return [];
  try {
    return JSON.parse(fs.readFileSync(VECTORS_PATH, 'utf-8')) as Chunk[];
  } catch {
    return [];
  }
}

export function saveVectorStore(chunks: Chunk[]): void {
  const dir = path.dirname(VECTORS_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(VECTORS_PATH, JSON.stringify(chunks, null, 2));
}

export interface BuildResult {
  success: true;
  chunksIndexed: number;
}
export interface BuildError {
  success: false;
  error: string;
}

export async function buildVectorStore(): Promise<BuildResult | BuildError> {
  try {
    // Extract text from PDF
    const resumeText = await extractPdfText(RESUME_PDF_PATH);
    if (!resumeText || resumeText.trim().length < 50) {
      return { success: false, error: 'Resume appears empty or could not be parsed.' };
    }

    // Chunk
    const rawChunks = chunkText(resumeText);
    if (rawChunks.length === 0) {
      return { success: false, error: 'Could not split resume into chunks.' };
    }

    // Embed in batches of 10 to respect API limits
    const allChunks: Chunk[] = [];
    const BATCH_SIZE = 10;

    for (let i = 0; i < rawChunks.length; i += BATCH_SIZE) {
      const batch = rawChunks.slice(i, i + BATCH_SIZE);
      const result = await embed(batch);

      if (result.error) {
        return { success: false, error: `Embedding failed: ${result.message}` };
      }

      for (let j = 0; j < batch.length; j++) {
        allChunks.push({
          text: batch[j],
          embedding: result.embeddings[j],
          index: i + j,
        });
      }
    }

    saveVectorStore(allChunks);
    return { success: true, chunksIndexed: allChunks.length };
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message ?? 'Unknown error building vector store.' };
  }
}

// ─── Cosine Similarity ────────────────────────────────────────────────────────

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

// ─── Retrieval ────────────────────────────────────────────────────────────────

export interface RetrievalResult {
  chunks: string[];
  error?: never;
}
export interface RetrievalError {
  chunks?: never;
  error: string;
}

export async function retrieve(query: string, topK = 3): Promise<RetrievalResult | RetrievalError> {
  const store = loadVectorStore();
  if (store.length === 0) {
    return { error: 'Resume not indexed yet. Run bun run db:index locally and redeploy.' };
  }

  const embedResult = await embed([query], 'query');
  if (embedResult.error) {
    return { error: embedResult.message };
  }

  const queryEmbedding = embedResult.embeddings[0];

  const scored = store.map((chunk) => ({
    text: chunk.text,
    score: cosineSimilarity(queryEmbedding, chunk.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, topK).map((s) => s.text);

  return { chunks: top };
}
