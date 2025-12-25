/**
 * Multimodal Content Types
 *
 * Types for handling text and image content in messages.
 */

/**
 * Text content part for messages
 */
export interface TextContentPart {
  type: 'text';
  text: string;
}

/**
 * Image content part for messages (OpenAI format used by widget)
 */
export interface ImageContentPart {
  type: 'image_url';
  image_url: { url: string };
}

/**
 * A single part of a message (text or image)
 */
export type MessageContentPart = TextContentPart | ImageContentPart;

/**
 * Message content - can be a simple string or multimodal array
 */
export type MessageContent = string | MessageContentPart[];

/**
 * AI SDK text content part
 */
export interface AISDKTextPart {
  type: 'text';
  text: string;
}

/**
 * AI SDK image content part
 */
export interface AISDKImagePart {
  type: 'image';
  image: string;
}

/**
 * AI SDK user content (for messages array)
 */
export type AISDKUserContent = string | Array<AISDKTextPart | AISDKImagePart>;

/**
 * Convert our MessageContent to AI SDK UserContent format
 */
export function toAISDKContent(content: MessageContent): AISDKUserContent {
  if (typeof content === 'string') {
    return content;
  }

  return content.map((part) => {
    if (part.type === 'text') {
      return { type: 'text' as const, text: part.text };
    }
    // Convert image_url format to AI SDK image format
    return { type: 'image' as const, image: part.image_url.url };
  });
}

/**
 * Extract text from message content (handles both string and array)
 */
export function extractTextFromContent(content: MessageContent): string {
  if (typeof content === 'string') {
    return content;
  }
  return content
    .filter((part): part is TextContentPart => part.type === 'text')
    .map((part) => part.text)
    .join('\n');
}
