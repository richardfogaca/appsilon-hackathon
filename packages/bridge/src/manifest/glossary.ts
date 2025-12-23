/**
 * Glossary Utilities
 *
 * Provides lookup and search capabilities for the manifest glossary.
 * All lookups are case-insensitive.
 */

import type { GlossaryEntry } from './types';

// =============================================================================
// Helpers
// =============================================================================

/**
 * Normalizes a string for comparison (lowercase, trimmed).
 */
function normalize(str: string): string {
  return str.toLowerCase().trim();
}

/**
 * Checks if a search term matches any part of a target string.
 */
function containsMatch(target: string, search: string): boolean {
  return normalize(target).includes(normalize(search));
}

// =============================================================================
// Lookup Functions
// =============================================================================

/**
 * Looks up a term in the glossary by exact term or synonym match.
 *
 * @param glossary - The glossary entries to search
 * @param term - The term to look up (case-insensitive)
 * @returns The matching glossary entry, or undefined if not found
 *
 * @example
 * ```typescript
 * const entry = lookupTerm(glossary, 'ARR');
 * // Also matches synonyms:
 * const entry = lookupTerm(glossary, 'annual revenue');
 * ```
 */
export function lookupTerm(
  glossary: GlossaryEntry[],
  term: string
): GlossaryEntry | undefined {
  const normalizedTerm = normalize(term);

  for (const entry of glossary) {
    // Check exact term match
    if (normalize(entry.term) === normalizedTerm) {
      return entry;
    }

    // Check synonyms
    if (entry.synonyms) {
      for (const synonym of entry.synonyms) {
        if (normalize(synonym) === normalizedTerm) {
          return entry;
        }
      }
    }
  }

  return undefined;
}

/**
 * Searches the glossary for entries matching a query.
 * Searches in terms, definitions, and synonyms.
 *
 * @param glossary - The glossary entries to search
 * @param query - The search query (case-insensitive)
 * @returns Matching entries, sorted by relevance (exact term matches first)
 *
 * @example
 * ```typescript
 * const matches = searchGlossary(glossary, 'revenue');
 * // Returns entries with 'revenue' in term, definition, or synonyms
 * ```
 */
export function searchGlossary(
  glossary: GlossaryEntry[],
  query: string
): GlossaryEntry[] {
  const normalizedQuery = normalize(query);

  // Empty query returns empty results
  if (!normalizedQuery) {
    return [];
  }

  // Track matches with their priority (lower = higher priority)
  const matches: Array<{ entry: GlossaryEntry; priority: number }> = [];

  for (const entry of glossary) {
    let matched = false;
    let priority = 3; // Default priority (lowest)

    // Priority 0: Exact term match
    if (normalize(entry.term) === normalizedQuery) {
      priority = 0;
      matched = true;
    }
    // Priority 1: Term contains query
    else if (containsMatch(entry.term, normalizedQuery)) {
      priority = 1;
      matched = true;
    }
    // Priority 2: Synonym match
    else if (entry.synonyms?.some((s) => containsMatch(s, normalizedQuery))) {
      priority = 2;
      matched = true;
    }
    // Priority 3: Definition contains query
    else if (containsMatch(entry.definition, normalizedQuery)) {
      priority = 3;
      matched = true;
    }

    if (matched) {
      matches.push({ entry, priority });
    }
  }

  // Sort by priority and return entries only
  return matches
    .sort((a, b) => a.priority - b.priority)
    .map((m) => m.entry);
}

/**
 * Gets the related terms for a given term.
 *
 * @param glossary - The glossary entries to search
 * @param term - The term to find relations for (can be a synonym)
 * @returns Array of related term names, or empty array if none
 *
 * @example
 * ```typescript
 * const related = getRelatedTerms(glossary, 'ARR');
 * // Returns ['MRR', 'Revenue'] if those are listed as related
 * ```
 */
export function getRelatedTerms(
  glossary: GlossaryEntry[],
  term: string
): string[] {
  // First find the entry (supports synonym lookup)
  const entry = lookupTerm(glossary, term);

  if (!entry || !entry.relatedTerms) {
    return [];
  }

  return entry.relatedTerms;
}
