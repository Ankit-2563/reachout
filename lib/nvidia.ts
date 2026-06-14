import OpenAI from 'openai';

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';
const CHAT_MODEL = 'meta/llama-3.1-70b-instruct';
const EMBED_MODEL = 'nvidia/nv-embedqa-e5-v5';

function getClient(): OpenAI {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    throw new Error('NVIDIA_API_KEY is not set in .env.local');
  }
  return new OpenAI({
    apiKey,
    baseURL: NVIDIA_BASE_URL,
  });
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatResult {
  text: string;
  error?: never;
}

export interface ChatError {
  text?: never;
  error: 'rate_limited' | 'api_error' | 'no_key';
  message: string;
}

export type ChatResponse = ChatResult | ChatError;

export async function chat(messages: ChatMessage[], temperature = 0.7): Promise<ChatResponse> {
  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      model: CHAT_MODEL,
      messages,
      temperature,
      max_tokens: 1024,
    });
    const text = completion.choices[0]?.message?.content ?? '';
    return { text };
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string; code?: string };

    if (!process.env.NVIDIA_API_KEY) {
      return { error: 'no_key', message: 'NVIDIA_API_KEY is not configured. Go to Settings to add it.' };
    }

    if (error?.status === 429) {
      return { error: 'rate_limited', message: 'API rate limited — wait 60 seconds and try again.' };
    }

    return {
      error: 'api_error',
      message: error?.message ?? 'An unknown NVIDIA API error occurred.',
    };
  }
}

export interface EmbedResult {
  embeddings: number[][];
  error?: never;
}

export interface EmbedError {
  embeddings?: never;
  error: 'rate_limited' | 'api_error' | 'no_key';
  message: string;
}

export type EmbedResponse = EmbedResult | EmbedError;

export async function embed(
  texts: string[],
  inputType: 'passage' | 'query' = 'passage'
): Promise<EmbedResponse> {
  try {
    const client = getClient();
    const response = await client.embeddings.create({
      model: EMBED_MODEL,
      input: texts,
      encoding_format: 'float',
      input_type: inputType,
    } as any);
    const embeddings = response.data
      .sort((a, b) => a.index - b.index)
      .map((d) => d.embedding);
    return { embeddings };
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };

    if (!process.env.NVIDIA_API_KEY) {
      return { error: 'no_key', message: 'NVIDIA_API_KEY is not configured.' };
    }

    if (error?.status === 429) {
      return { error: 'rate_limited', message: 'API rate limited — wait 60 seconds and try again.' };
    }

    return {
      error: 'api_error',
      message: error?.message ?? 'Embedding API error.',
    };
  }
}
