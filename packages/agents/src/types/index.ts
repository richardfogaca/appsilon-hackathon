/**
 * Type Exports
 */

export type { ToolContext } from './tool-context';
export type {
  TextContentPart,
  ImageContentPart,
  MessageContentPart,
  MessageContent,
  AISDKTextPart,
  AISDKImagePart,
  AISDKUserContent,
} from './multimodal';
export { extractTextFromContent, toAISDKContent } from './multimodal';
export type {
  // Introspection
  GetComponentsResult,
  GetCurrentContextResult,
  GetDataSchemaResult,
  // Navigation
  GetNavigationTreeResult,
  NavigateToResult,
  GetCurrentPathResult,
  // Location
  SearchComponentsResult,
  HighlightElementResult,
  ClearHighlightsResult,
  ScrollToElementResult,
  // Action
  GetAvailableActionsResult,
  ExecuteActionResult,
  // Data
  QueryDataResult,
} from './tool-results';
