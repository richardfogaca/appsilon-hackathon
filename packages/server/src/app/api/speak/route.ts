/**
 * POST /api/speak
 *
 * Text-to-Speech endpoint using OpenAI TTS API.
 * Returns MP3 audio stream for the given text.
 */

import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { CORS_HEADERS } from '@/lib/streaming/sse-encoder';

// Lazy-load to avoid build-time initialization when env vars aren't available
let openai: OpenAI | null = null;
function getOpenAI() {
  if (!openai) {
    openai = new OpenAI();
  }
  return openai;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function POST(request: NextRequest) {
  try {
    const { text, voice = 'nova' } = await request.json();

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'No text provided' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // Truncate very long text to avoid excessive costs/latency
    const truncatedText = text.slice(0, 4096);

    const mp3Response = await getOpenAI().audio.speech.create({
      model: 'tts-1',
      voice: voice as 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer',
      input: truncatedText,
      response_format: 'mp3',
    });

    // Stream the audio response
    return new Response(mp3Response.body, {
      headers: {
        'Content-Type': 'audio/mpeg',
        ...CORS_HEADERS,
      },
    });
  } catch (error) {
    console.error('[/api/speak] Error:', error);

    const message = error instanceof Error ? error.message : 'Text-to-speech failed';
    return NextResponse.json(
      { error: message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
