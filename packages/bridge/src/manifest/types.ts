/**
 * Dashboard Manifest Types
 *
 * Provides type definitions and type guards for the manifest schema
 * that enables Level 1+ capabilities beyond auto-discovery.
 */

import type { CapabilityLevel, ComponentType } from '../protocol/types';

// =============================================================================
// Glossary Types
// =============================================================================

/**
 * A glossary entry defining a business term used in the dashboard.
 */
export interface GlossaryEntry {
  /** The term being defined */
  term: string;
  /** The definition of the term */
  definition: string;
  /** Alternative names for the term */
  synonyms?: string[];
  /** Related terms that may be of interest */
  relatedTerms?: string[];
}

/**
 * Type guard for GlossaryEntry
 */
export function isGlossaryEntry(value: unknown): value is GlossaryEntry {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (typeof obj.term !== 'string' || typeof obj.definition !== 'string') {
    return false;
  }

  if (obj.synonyms !== undefined && !Array.isArray(obj.synonyms)) {
    return false;
  }

  if (obj.relatedTerms !== undefined && !Array.isArray(obj.relatedTerms)) {
    return false;
  }

  return true;
}

// =============================================================================
// Component Types
// =============================================================================

/**
 * Data binding configuration for a component.
 */
export interface ManifestDataBinding {
  /** ID of the data source */
  source: string;
  /** Fields from the data source used by this component */
  fields: string[];
}

/**
 * A component defined in the manifest.
 */
export interface ManifestComponent {
  /** Unique identifier for the component */
  id: string;
  /** Human-readable label */
  label: string;
  /** Optional description of what the component shows */
  description?: string;
  /** Component type classification */
  type?: ComponentType;
  /** Data binding configuration */
  dataBinding?: ManifestDataBinding;
}

/**
 * Type guard for ManifestComponent
 */
export function isManifestComponent(value: unknown): value is ManifestComponent {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (typeof obj.id !== 'string' || typeof obj.label !== 'string') {
    return false;
  }

  if (obj.description !== undefined && typeof obj.description !== 'string') {
    return false;
  }

  return true;
}

// =============================================================================
// Page Types
// =============================================================================

/**
 * A page defined in the manifest.
 */
export interface ManifestPage {
  /** Unique identifier for the page */
  id: string;
  /** Page title */
  title: string;
  /** Optional description of the page purpose */
  description?: string;
  /** Components on this page */
  components?: ManifestComponent[];
}

/**
 * Type guard for ManifestPage
 */
export function isManifestPage(value: unknown): value is ManifestPage {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (typeof obj.id !== 'string' || typeof obj.title !== 'string') {
    return false;
  }

  if (obj.description !== undefined && typeof obj.description !== 'string') {
    return false;
  }

  if (obj.components !== undefined) {
    if (!Array.isArray(obj.components)) {
      return false;
    }
    for (const component of obj.components) {
      if (!isManifestComponent(component)) {
        return false;
      }
    }
  }

  return true;
}

// =============================================================================
// Navigation Types
// =============================================================================

/**
 * A navigation node defined in the manifest.
 */
export interface ManifestNavigationNode {
  /** Unique identifier for the node */
  id: string;
  /** Display label */
  label: string;
  /** Navigation path */
  path: string;
  /** Optional description */
  description?: string;
  /** Child navigation nodes */
  children?: ManifestNavigationNode[];
}

/**
 * Type guard for ManifestNavigationNode
 */
export function isManifestNavigationNode(value: unknown): value is ManifestNavigationNode {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (
    typeof obj.id !== 'string' ||
    typeof obj.label !== 'string' ||
    typeof obj.path !== 'string'
  ) {
    return false;
  }

  if (obj.description !== undefined && typeof obj.description !== 'string') {
    return false;
  }

  if (obj.children !== undefined) {
    if (!Array.isArray(obj.children)) {
      return false;
    }
    for (const child of obj.children) {
      if (!isManifestNavigationNode(child)) {
        return false;
      }
    }
  }

  return true;
}

// =============================================================================
// Data Source Types
// =============================================================================

/**
 * A field in a data source.
 */
export interface ManifestDataField {
  /** Field name */
  name: string;
  /** Field type */
  type: 'string' | 'number' | 'date' | 'boolean' | 'array' | 'object';
  /** Optional description */
  description?: string;
  /** Whether this field can be filtered */
  filterable?: boolean;
  /** Whether this field can be aggregated */
  aggregatable?: boolean;
}

/**
 * A data source defined in the manifest.
 */
export interface ManifestDataSource {
  /** Unique identifier */
  id: string;
  /** Display name */
  name: string;
  /** Optional description */
  description?: string;
  /** Fields in this data source */
  fields?: ManifestDataField[];
}

/**
 * Type guard for ManifestDataSource
 */
export function isManifestDataSource(value: unknown): value is ManifestDataSource {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (typeof obj.id !== 'string' || typeof obj.name !== 'string') {
    return false;
  }

  if (obj.description !== undefined && typeof obj.description !== 'string') {
    return false;
  }

  if (obj.fields !== undefined && !Array.isArray(obj.fields)) {
    return false;
  }

  return true;
}

// =============================================================================
// Action Types
// =============================================================================

/**
 * A parameter for an action.
 */
export interface ManifestActionParameter {
  /** Parameter name */
  name: string;
  /** Parameter type */
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'enum';
  /** Whether the parameter is required */
  required: boolean;
  /** Optional description */
  description?: string;
  /** Enum values if type is 'enum' */
  enumValues?: string[];
  /** Default value */
  default?: unknown;
}

/**
 * An action defined in the manifest.
 */
export interface ManifestAction {
  /** Unique identifier */
  id: string;
  /** Display name */
  name: string;
  /** Description of what the action does */
  description: string;
  /** Action category */
  category?: 'create' | 'update' | 'delete' | 'navigate' | 'configure';
  /** Action parameters */
  parameters?: ManifestActionParameter[];
}

/**
 * Type guard for ManifestAction
 */
export function isManifestAction(value: unknown): value is ManifestAction {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (
    typeof obj.id !== 'string' ||
    typeof obj.name !== 'string' ||
    typeof obj.description !== 'string'
  ) {
    return false;
  }

  if (obj.category !== undefined) {
    const validCategories = ['create', 'update', 'delete', 'navigate', 'configure'];
    if (!validCategories.includes(obj.category as string)) {
      return false;
    }
  }

  if (obj.parameters !== undefined && !Array.isArray(obj.parameters)) {
    return false;
  }

  return true;
}

// =============================================================================
// Component Group Types
// =============================================================================

/**
 * A group of related components.
 */
export interface ComponentGroup {
  /** Unique identifier */
  id: string;
  /** Display label */
  label: string;
  /** Optional description */
  description?: string;
  /** IDs of components in this group */
  componentIds: string[];
}

/**
 * Type guard for ComponentGroup
 */
export function isComponentGroup(value: unknown): value is ComponentGroup {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (typeof obj.id !== 'string' || typeof obj.label !== 'string') {
    return false;
  }

  if (!Array.isArray(obj.componentIds)) {
    return false;
  }

  if (obj.description !== undefined && typeof obj.description !== 'string') {
    return false;
  }

  return true;
}

// =============================================================================
// Dashboard Manifest
// =============================================================================

/** Valid capability levels */
const VALID_CAPABILITY_LEVELS = ['level-0', 'level-1', 'level-2', 'level-3'];

/**
 * The complete dashboard manifest structure.
 */
export interface DashboardManifest {
  /** Dashboard name */
  name: string;
  /** Manifest version */
  version: string;
  /** Dashboard description */
  description: string;
  /** Optional author */
  author?: string;
  /** Last updated date */
  lastUpdated?: string;
  /** Capability level of the dashboard */
  capabilityLevel?: CapabilityLevel;
  /** Instructions for the AI assistant */
  aiInstructions?: string;
  /** Glossary of business terms */
  glossary?: GlossaryEntry[];
  /** Navigation structure */
  navigation?: ManifestNavigationNode[];
  /** Page definitions */
  pages?: ManifestPage[];
  /** Data source definitions */
  dataSources?: ManifestDataSource[];
  /** Available actions */
  actions?: ManifestAction[];
  /** Component groupings */
  componentGroups?: ComponentGroup[];
}

/**
 * Type guard for DashboardManifest
 */
export function isDashboardManifest(value: unknown): value is DashboardManifest {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const obj = value as Record<string, unknown>;

  // Required fields
  if (
    typeof obj.name !== 'string' ||
    typeof obj.version !== 'string' ||
    typeof obj.description !== 'string'
  ) {
    return false;
  }

  // Optional string fields
  if (obj.author !== undefined && typeof obj.author !== 'string') {
    return false;
  }
  if (obj.lastUpdated !== undefined && typeof obj.lastUpdated !== 'string') {
    return false;
  }
  if (obj.aiInstructions !== undefined && typeof obj.aiInstructions !== 'string') {
    return false;
  }

  // Capability level validation
  if (obj.capabilityLevel !== undefined) {
    if (!VALID_CAPABILITY_LEVELS.includes(obj.capabilityLevel as string)) {
      return false;
    }
  }

  // Glossary validation
  if (obj.glossary !== undefined) {
    if (!Array.isArray(obj.glossary)) {
      return false;
    }
    for (const entry of obj.glossary) {
      if (!isGlossaryEntry(entry)) {
        return false;
      }
    }
  }

  // Navigation validation
  if (obj.navigation !== undefined) {
    if (!Array.isArray(obj.navigation)) {
      return false;
    }
    for (const node of obj.navigation) {
      if (!isManifestNavigationNode(node)) {
        return false;
      }
    }
  }

  // Pages validation
  if (obj.pages !== undefined) {
    if (!Array.isArray(obj.pages)) {
      return false;
    }
    for (const page of obj.pages) {
      if (!isManifestPage(page)) {
        return false;
      }
    }
  }

  // Data sources validation
  if (obj.dataSources !== undefined) {
    if (!Array.isArray(obj.dataSources)) {
      return false;
    }
    for (const source of obj.dataSources) {
      if (!isManifestDataSource(source)) {
        return false;
      }
    }
  }

  // Actions validation
  if (obj.actions !== undefined) {
    if (!Array.isArray(obj.actions)) {
      return false;
    }
    for (const action of obj.actions) {
      if (!isManifestAction(action)) {
        return false;
      }
    }
  }

  // Component groups validation
  if (obj.componentGroups !== undefined) {
    if (!Array.isArray(obj.componentGroups)) {
      return false;
    }
    for (const group of obj.componentGroups) {
      if (!isComponentGroup(group)) {
        return false;
      }
    }
  }

  return true;
}
