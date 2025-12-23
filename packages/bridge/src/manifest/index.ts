/**
 * Dashboard Manifest Module
 *
 * Provides manifest loading, validation, and utilities for Level 1+
 * capabilities beyond auto-discovery.
 */

// Types
export type {
  DashboardManifest,
  GlossaryEntry,
  ManifestComponent,
  ManifestDataBinding,
  ManifestPage,
  ManifestNavigationNode,
  ManifestDataSource,
  ManifestDataField,
  ManifestAction,
  ManifestActionParameter,
  ComponentGroup,
} from './types';

// Type Guards
export {
  isGlossaryEntry,
  isManifestComponent,
  isManifestPage,
  isManifestNavigationNode,
  isManifestDataSource,
  isManifestAction,
  isComponentGroup,
  isDashboardManifest,
} from './types';

// Loader
export type {
  ManifestLoadOptions,
  ManifestLoadResult,
  ManifestLoadSuccess,
  ManifestLoadError,
} from './loader';

export { loadManifest } from './loader';

// Validator
export type {
  ManifestValidationResult,
  ManifestValidationError,
} from './validator';

export { validateManifest } from './validator';

// Glossary
export { lookupTerm, searchGlossary, getRelatedTerms } from './glossary';

// Merger
export { mergeWithManifest, mergeComponent, mergeNavigation } from './merger';
