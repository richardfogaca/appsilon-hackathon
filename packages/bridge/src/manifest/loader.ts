/**
 * Manifest Loader
 *
 * Handles loading dashboard manifests from various sources:
 * - JSON strings
 * - YAML strings
 * - Plain objects
 * - URLs (fetch)
 */

import YAML from 'yaml';
import type { DashboardManifest } from './types';
import { validateManifest, type ManifestValidationError } from './validator';

// =============================================================================
// Types
// =============================================================================

/**
 * Options for loading a manifest.
 */
export interface ManifestLoadOptions {
  /** Skip validation after parsing (default: false) */
  skipValidation?: boolean;
}

/**
 * Successful manifest load result.
 */
export interface ManifestLoadSuccess {
  success: true;
  manifest: DashboardManifest;
}

/**
 * Failed manifest load result.
 */
export interface ManifestLoadError {
  success: false;
  error: string;
  validationErrors?: ManifestValidationError[];
}

/**
 * Result of loading a manifest.
 */
export type ManifestLoadResult = ManifestLoadSuccess | ManifestLoadError;

// =============================================================================
// Helpers
// =============================================================================

/**
 * Attempts to parse a string as JSON.
 * Returns null if parsing fails.
 */
function tryParseJson(content: string): unknown | null {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/**
 * Attempts to parse a string as YAML.
 * Returns null if parsing fails.
 */
function tryParseYaml(content: string): unknown | null {
  try {
    return YAML.parse(content);
  } catch {
    return null;
  }
}

/**
 * Determines if a string looks like JSON (starts with { or [).
 */
function looksLikeJson(content: string): boolean {
  const trimmed = content.trim();
  return trimmed.startsWith('{') || trimmed.startsWith('[');
}

/**
 * Fetches content from a URL.
 */
async function fetchUrl(url: URL): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.text();
}

// =============================================================================
// Main Loader
// =============================================================================

/**
 * Loads a dashboard manifest from various sources.
 *
 * @param source - The manifest source (string, URL, or object)
 * @param options - Loading options
 * @returns The load result with manifest or error
 *
 * @example
 * ```typescript
 * // Load from YAML string
 * const result = await loadManifest(yamlContent);
 *
 * // Load from object
 * const result = await loadManifest({ name: 'Dashboard', ... });
 *
 * // Load from URL
 * const result = await loadManifest(new URL('https://example.com/manifest.yaml'));
 * ```
 */
export async function loadManifest(
  source: string | URL | object,
  options: ManifestLoadOptions = {}
): Promise<ManifestLoadResult> {
  const { skipValidation = false } = options;

  let parsed: unknown;

  try {
    // Handle URL source
    if (source instanceof URL) {
      let content: string;
      try {
        content = await fetchUrl(source);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          success: false,
          error: `Failed to fetch manifest: ${message}`,
        };
      }

      // Parse the fetched content
      if (looksLikeJson(content)) {
        parsed = tryParseJson(content);
        if (parsed === null) {
          return {
            success: false,
            error: 'Failed to parse manifest as JSON',
          };
        }
      } else {
        parsed = tryParseYaml(content);
        if (parsed === null) {
          return {
            success: false,
            error: 'Failed to parse manifest as YAML',
          };
        }
      }
    }
    // Handle string source
    else if (typeof source === 'string') {
      const trimmed = source.trim();

      // Handle empty string
      if (!trimmed) {
        return {
          success: false,
          error: 'Manifest content is empty',
        };
      }

      // Try to determine format and parse
      if (looksLikeJson(trimmed)) {
        parsed = tryParseJson(trimmed);
        if (parsed === null) {
          // Try YAML as fallback
          parsed = tryParseYaml(trimmed);
          if (parsed === null) {
            return {
              success: false,
              error: 'Failed to parse manifest: invalid JSON or YAML syntax',
            };
          }
        }
      } else {
        // Assume YAML
        parsed = tryParseYaml(trimmed);
        if (parsed === null) {
          return {
            success: false,
            error: 'Failed to parse manifest: invalid YAML syntax',
          };
        }
      }
    }
    // Handle object source (already parsed)
    else if (typeof source === 'object' && source !== null) {
      parsed = source;
    } else {
      return {
        success: false,
        error: 'Invalid manifest source: must be string, URL, or object',
      };
    }

    // Check if parsing resulted in null/undefined
    if (parsed === null || parsed === undefined) {
      return {
        success: false,
        error: 'Failed to parse manifest: result is empty',
      };
    }

    // Skip validation if requested
    if (skipValidation) {
      return {
        success: true,
        manifest: parsed as DashboardManifest,
      };
    }

    // Validate the parsed manifest
    const validationResult = validateManifest(parsed);

    if (!validationResult.valid) {
      return {
        success: false,
        error: 'Manifest validation failed',
        validationErrors: validationResult.errors,
      };
    }

    return {
      success: true,
      manifest: validationResult.manifest!,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Unexpected error loading manifest: ${message}`,
    };
  }
}
