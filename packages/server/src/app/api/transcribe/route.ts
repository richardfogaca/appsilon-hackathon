/**
 * POST /api/transcribe
 *
 * Audio transcription endpoint using OpenAI Whisper/gpt-4o-transcribe.
 */

import { NextRequest, NextResponse } from 'next/server';
import OpenAI, { toFile } from 'openai';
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
    const formData = await request.formData();
    const audioBlob = formData.get('audio');

    if (!audioBlob || !(audioBlob instanceof Blob)) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // Convert Blob to File for OpenAI API
    const audioFile = await toFile(audioBlob, 'audio.webm', {
      type: audioBlob.type || 'audio/webm',
    });

    const transcription = await getOpenAI().audio.transcriptions.create({
      file: audioFile,
      model: 'gpt-4o-mini-transcribe',
      language: 'en',
    });

    return NextResponse.json(
      { text: transcription.text },
      { headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error('[/api/transcribe] Error:', error);

    const message = error instanceof Error ? error.message : 'Transcription failed';
    return NextResponse.json(
      { error: message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
