import { describe, it, expect } from 'vitest';
import { parseSSEEvent, parseSSELine } from '@/lib/sse-parser';

describe('parseSSELine', () => {
  it('extracts data from SSE line', () => {
    const line = 'data: {"type":"text-delta","textDelta":"Hello"}';
    const result = parseSSELine(line);
    expect(result).toEqual({ type: 'text-delta', textDelta: 'Hello' });
  });

  it('returns null for non-data lines', () => {
    expect(parseSSELine('event: message')).toBeNull();
    expect(parseSSELine('id: 123')).toBeNull();
    expect(parseSSELine(': comment')).toBeNull();
    expect(parseSSELine('')).toBeNull();
  });

  it('returns null for invalid JSON', () => {
    expect(parseSSELine('data: not-json')).toBeNull();
    expect(parseSSELine('data: {invalid}')).toBeNull();
  });
});

describe('parseSSEEvent', () => {
  it('parses text-delta events', () => {
    const data = 'data: {"type":"text-delta","textDelta":"Hello, world!"}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'text-delta',
      textDelta: 'Hello, world!',
    });
  });

  it('parses tool-call events', () => {
    const data = 'data: {"type":"tool-call","toolCallId":"tc-123","toolName":"highlightElement","args":{"selector":"#chart"}}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'tool-call',
      toolCallId: 'tc-123',
      toolName: 'highlightElement',
      args: { selector: '#chart' },
    });
  });

  it('parses tool-result events', () => {
    const data = 'data: {"type":"tool-result","toolCallId":"tc-123","result":{"success":true}}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'tool-result',
      toolCallId: 'tc-123',
      result: { success: true },
    });
  });

  it('parses finish events', () => {
    const data = 'data: {"type":"finish","finishReason":"stop"}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'finish',
      finishReason: 'stop',
    });
  });

  it('parses finish events with usage', () => {
    const data = 'data: {"type":"finish","finishReason":"stop","usage":{"promptTokens":100,"completionTokens":50}}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'finish',
      finishReason: 'stop',
      usage: { promptTokens: 100, completionTokens: 50 },
    });
  });

  it('parses error events', () => {
    const data = 'data: {"type":"error","error":{"code":"rate_limit_exceeded","message":"Too many requests"}}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'error',
      error: {
        code: 'rate_limit_exceeded',
        message: 'Too many requests',
      },
    });
  });

  it('parses error events with retryAfter', () => {
    const data = 'data: {"type":"error","error":{"code":"rate_limit_exceeded","message":"Too many requests","retryAfter":60}}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'error',
      error: {
        code: 'rate_limit_exceeded',
        message: 'Too many requests',
        retryAfter: 60,
      },
    });
  });

  it('returns null for empty data', () => {
    expect(parseSSEEvent('')).toBeNull();
    expect(parseSSEEvent('   ')).toBeNull();
  });

  it('returns null for invalid JSON', () => {
    expect(parseSSEEvent('data: not-json')).toBeNull();
  });

  it('handles multiline SSE format', () => {
    const data = 'event: message\ndata: {"type":"text-delta","textDelta":"test"}';
    const event = parseSSEEvent(data);

    expect(event).toEqual({
      type: 'text-delta',
      textDelta: 'test',
    });
  });
});
