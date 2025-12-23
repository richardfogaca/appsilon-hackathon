import { describe, it, expect } from 'vitest';
import { lookupTerm, searchGlossary, getRelatedTerms } from '../../src/manifest/glossary';
import type { GlossaryEntry } from '../../src/manifest/types';

const sampleGlossary: GlossaryEntry[] = [
  {
    term: 'ARR',
    definition: 'Annual Recurring Revenue. The total revenue from subscriptions normalized to a year.',
    synonyms: ['annual revenue', 'yearly recurring revenue'],
    relatedTerms: ['MRR', 'Revenue'],
  },
  {
    term: 'MRR',
    definition: 'Monthly Recurring Revenue. The total revenue from subscriptions per month.',
    synonyms: ['monthly revenue'],
    relatedTerms: ['ARR'],
  },
  {
    term: 'Churn Rate',
    definition: 'The percentage of customers who stop using the service during a given period.',
    synonyms: ['attrition rate', 'customer churn'],
  },
  {
    term: 'LTV',
    definition: 'Lifetime Value. The total revenue expected from a customer over their relationship.',
    synonyms: ['CLV', 'customer lifetime value'],
    relatedTerms: ['CAC', 'Churn Rate'],
  },
  {
    term: 'CAC',
    definition: 'Customer Acquisition Cost. The cost to acquire a new customer.',
    relatedTerms: ['LTV'],
  },
];

describe('Glossary Utilities', () => {
  describe('lookupTerm', () => {
    it('should find term by exact match', () => {
      const result = lookupTerm(sampleGlossary, 'ARR');

      expect(result).toBeDefined();
      expect(result?.term).toBe('ARR');
      expect(result?.definition).toContain('Annual Recurring Revenue');
    });

    it('should find term by synonym', () => {
      const result = lookupTerm(sampleGlossary, 'annual revenue');

      expect(result).toBeDefined();
      expect(result?.term).toBe('ARR');
    });

    it('should be case-insensitive for term', () => {
      const result1 = lookupTerm(sampleGlossary, 'arr');
      const result2 = lookupTerm(sampleGlossary, 'Arr');
      const result3 = lookupTerm(sampleGlossary, 'ARR');

      expect(result1?.term).toBe('ARR');
      expect(result2?.term).toBe('ARR');
      expect(result3?.term).toBe('ARR');
    });

    it('should be case-insensitive for synonyms', () => {
      const result = lookupTerm(sampleGlossary, 'ANNUAL REVENUE');

      expect(result).toBeDefined();
      expect(result?.term).toBe('ARR');
    });

    it('should return undefined for unknown term', () => {
      const result = lookupTerm(sampleGlossary, 'Unknown Term');

      expect(result).toBeUndefined();
    });

    it('should handle empty glossary', () => {
      const result = lookupTerm([], 'ARR');

      expect(result).toBeUndefined();
    });

    it('should handle entries without synonyms', () => {
      const result = lookupTerm(sampleGlossary, 'CAC');

      expect(result).toBeDefined();
      expect(result?.term).toBe('CAC');
    });

    it('should find by partial synonym match', () => {
      // CLV is a synonym for LTV
      const result = lookupTerm(sampleGlossary, 'CLV');

      expect(result).toBeDefined();
      expect(result?.term).toBe('LTV');
    });
  });

  describe('searchGlossary', () => {
    it('should find terms matching query in term name', () => {
      const results = searchGlossary(sampleGlossary, 'revenue');

      expect(results.length).toBeGreaterThan(0);
      // ARR and MRR both have 'revenue' in their definitions
      const terms = results.map((r) => r.term);
      expect(terms).toContain('ARR');
      expect(terms).toContain('MRR');
    });

    it('should search in definitions', () => {
      const results = searchGlossary(sampleGlossary, 'subscription');

      expect(results.length).toBeGreaterThan(0);
      // Both ARR and MRR mention subscriptions
      const terms = results.map((r) => r.term);
      expect(terms.some((t) => t === 'ARR' || t === 'MRR')).toBe(true);
    });

    it('should search in synonyms', () => {
      const results = searchGlossary(sampleGlossary, 'attrition');

      expect(results.length).toBe(1);
      expect(results[0].term).toBe('Churn Rate');
    });

    it('should be case-insensitive', () => {
      const results1 = searchGlossary(sampleGlossary, 'ARR');
      const results2 = searchGlossary(sampleGlossary, 'arr');

      expect(results1.length).toBe(results2.length);
    });

    it('should return empty array for no matches', () => {
      const results = searchGlossary(sampleGlossary, 'xyznonexistent');

      expect(results).toEqual([]);
    });

    it('should handle empty query', () => {
      const results = searchGlossary(sampleGlossary, '');

      // Empty query could return all or none - implementation choice
      expect(Array.isArray(results)).toBe(true);
    });

    it('should return unique entries (no duplicates)', () => {
      // 'revenue' appears in multiple places for ARR
      const results = searchGlossary(sampleGlossary, 'revenue');
      const uniqueTerms = new Set(results.map((r) => r.term));

      expect(results.length).toBe(uniqueTerms.size);
    });

    it('should prioritize exact term matches', () => {
      const results = searchGlossary(sampleGlossary, 'ARR');

      // ARR should be first since it's an exact term match
      expect(results[0].term).toBe('ARR');
    });
  });

  describe('getRelatedTerms', () => {
    it('should return related terms for a term', () => {
      const related = getRelatedTerms(sampleGlossary, 'ARR');

      expect(related).toContain('MRR');
      expect(related).toContain('Revenue');
    });

    it('should return empty array if term has no relations', () => {
      const related = getRelatedTerms(sampleGlossary, 'Churn Rate');

      expect(related).toEqual([]);
    });

    it('should return empty array for unknown term', () => {
      const related = getRelatedTerms(sampleGlossary, 'Unknown');

      expect(related).toEqual([]);
    });

    it('should be case-insensitive', () => {
      const related1 = getRelatedTerms(sampleGlossary, 'arr');
      const related2 = getRelatedTerms(sampleGlossary, 'ARR');

      expect(related1).toEqual(related2);
    });

    it('should work with synonym lookup', () => {
      // Looking up by synonym should still return related terms
      const related = getRelatedTerms(sampleGlossary, 'annual revenue');

      expect(related).toContain('MRR');
    });

    it('should handle empty glossary', () => {
      const related = getRelatedTerms([], 'ARR');

      expect(related).toEqual([]);
    });
  });

  describe('edge cases', () => {
    it('should handle glossary entries with empty synonyms array', () => {
      const glossary: GlossaryEntry[] = [
        { term: 'Test', definition: 'A test term', synonyms: [] },
      ];

      const result = lookupTerm(glossary, 'Test');
      expect(result?.term).toBe('Test');
    });

    it('should handle special characters in search', () => {
      const glossary: GlossaryEntry[] = [
        { term: 'C++', definition: 'A programming language' },
      ];

      const result = lookupTerm(glossary, 'C++');
      expect(result?.term).toBe('C++');
    });

    it('should handle whitespace in queries', () => {
      const result = lookupTerm(sampleGlossary, '  ARR  ');

      expect(result?.term).toBe('ARR');
    });
  });
});
