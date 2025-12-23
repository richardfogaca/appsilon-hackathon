/**
 * Manifest Validator
 *
 * Provides comprehensive validation of dashboard manifests with
 * helpful error messages including field paths.
 */

import type {
  DashboardManifest,
  GlossaryEntry,
  ManifestComponent,
  ManifestPage,
  ManifestNavigationNode,
  ManifestDataSource,
  ManifestAction,
  ComponentGroup,
} from './types';

// =============================================================================
// Validation Result Types
// =============================================================================

/**
 * An error found during manifest validation.
 */
export interface ManifestValidationError {
  /** Path to the field with the error (e.g., "pages[0].components[1].label") */
  field: string;
  /** Human-readable error message */
  message: string;
  /** Error code for programmatic handling */
  code: 'REQUIRED' | 'INVALID_TYPE' | 'INVALID_VALUE' | 'INVALID_FORMAT';
}

/**
 * Result of manifest validation.
 */
export interface ManifestValidationResult {
  /** Whether the manifest is valid */
  valid: boolean;
  /** List of validation errors */
  errors: ManifestValidationError[];
  /** The validated manifest (only if valid) */
  manifest?: DashboardManifest;
}

// =============================================================================
// Validation Helpers
// =============================================================================

const VALID_CAPABILITY_LEVELS = ['level-0', 'level-1', 'level-2', 'level-3'];
const VALID_ACTION_CATEGORIES = ['create', 'update', 'delete', 'navigate', 'configure'];

function addError(
  errors: ManifestValidationError[],
  field: string,
  message: string,
  code: ManifestValidationError['code']
): void {
  errors.push({ field, message, code });
}

function validateString(
  value: unknown,
  field: string,
  errors: ManifestValidationError[],
  required: boolean = true
): boolean {
  if (value === undefined || value === null) {
    if (required) {
      addError(errors, field, `${field} is required`, 'REQUIRED');
    }
    return !required;
  }
  if (typeof value !== 'string') {
    addError(errors, field, `${field} must be a string`, 'INVALID_TYPE');
    return false;
  }
  return true;
}

function validateArray(
  value: unknown,
  field: string,
  errors: ManifestValidationError[]
): boolean {
  if (value === undefined || value === null) {
    return true; // Arrays are optional
  }
  if (!Array.isArray(value)) {
    addError(errors, field, `${field} must be an array`, 'INVALID_TYPE');
    return false;
  }
  return true;
}

function validateEnum(
  value: unknown,
  field: string,
  validValues: string[],
  errors: ManifestValidationError[]
): boolean {
  if (value === undefined || value === null) {
    return true; // Optional field
  }
  if (typeof value !== 'string' || !validValues.includes(value)) {
    addError(
      errors,
      field,
      `${field} must be one of: ${validValues.join(', ')}`,
      'INVALID_VALUE'
    );
    return false;
  }
  return true;
}

// =============================================================================
// Nested Validators
// =============================================================================

function validateGlossaryEntry(
  entry: unknown,
  path: string,
  errors: ManifestValidationError[]
): entry is GlossaryEntry {
  if (entry === null || typeof entry !== 'object') {
    addError(errors, path, `${path} must be an object`, 'INVALID_TYPE');
    return false;
  }

  const obj = entry as Record<string, unknown>;
  let valid = true;

  if (!validateString(obj.term, `${path}.term`, errors)) {
    valid = false;
  }
  if (!validateString(obj.definition, `${path}.definition`, errors)) {
    valid = false;
  }

  if (obj.synonyms !== undefined && !Array.isArray(obj.synonyms)) {
    addError(errors, `${path}.synonyms`, `${path}.synonyms must be an array`, 'INVALID_TYPE');
    valid = false;
  }

  if (obj.relatedTerms !== undefined && !Array.isArray(obj.relatedTerms)) {
    addError(
      errors,
      `${path}.relatedTerms`,
      `${path}.relatedTerms must be an array`,
      'INVALID_TYPE'
    );
    valid = false;
  }

  return valid;
}

function validateManifestComponent(
  component: unknown,
  path: string,
  errors: ManifestValidationError[]
): component is ManifestComponent {
  if (component === null || typeof component !== 'object') {
    addError(errors, path, `${path} must be an object`, 'INVALID_TYPE');
    return false;
  }

  const obj = component as Record<string, unknown>;
  let valid = true;

  if (!validateString(obj.id, `${path}.id`, errors)) {
    valid = false;
  }
  if (!validateString(obj.label, `${path}.label`, errors)) {
    valid = false;
  }
  validateString(obj.description, `${path}.description`, errors, false);

  return valid;
}

function validateManifestPage(
  page: unknown,
  path: string,
  errors: ManifestValidationError[]
): page is ManifestPage {
  if (page === null || typeof page !== 'object') {
    addError(errors, path, `${path} must be an object`, 'INVALID_TYPE');
    return false;
  }

  const obj = page as Record<string, unknown>;
  let valid = true;

  if (!validateString(obj.id, `${path}.id`, errors)) {
    valid = false;
  }
  if (!validateString(obj.title, `${path}.title`, errors)) {
    valid = false;
  }
  validateString(obj.description, `${path}.description`, errors, false);

  if (obj.components !== undefined) {
    if (!validateArray(obj.components, `${path}.components`, errors)) {
      valid = false;
    } else if (Array.isArray(obj.components)) {
      for (let i = 0; i < obj.components.length; i++) {
        if (!validateManifestComponent(obj.components[i], `${path}.components[${i}]`, errors)) {
          valid = false;
        }
      }
    }
  }

  return valid;
}

function validateManifestNavigationNode(
  node: unknown,
  path: string,
  errors: ManifestValidationError[]
): node is ManifestNavigationNode {
  if (node === null || typeof node !== 'object') {
    addError(errors, path, `${path} must be an object`, 'INVALID_TYPE');
    return false;
  }

  const obj = node as Record<string, unknown>;
  let valid = true;

  if (!validateString(obj.id, `${path}.id`, errors)) {
    valid = false;
  }
  if (!validateString(obj.label, `${path}.label`, errors)) {
    valid = false;
  }
  if (!validateString(obj.path, `${path}.path`, errors)) {
    valid = false;
  }
  validateString(obj.description, `${path}.description`, errors, false);

  if (obj.children !== undefined) {
    if (!validateArray(obj.children, `${path}.children`, errors)) {
      valid = false;
    } else if (Array.isArray(obj.children)) {
      for (let i = 0; i < obj.children.length; i++) {
        if (!validateManifestNavigationNode(obj.children[i], `${path}.children[${i}]`, errors)) {
          valid = false;
        }
      }
    }
  }

  return valid;
}

function validateManifestDataSource(
  source: unknown,
  path: string,
  errors: ManifestValidationError[]
): source is ManifestDataSource {
  if (source === null || typeof source !== 'object') {
    addError(errors, path, `${path} must be an object`, 'INVALID_TYPE');
    return false;
  }

  const obj = source as Record<string, unknown>;
  let valid = true;

  if (!validateString(obj.id, `${path}.id`, errors)) {
    valid = false;
  }
  if (!validateString(obj.name, `${path}.name`, errors)) {
    valid = false;
  }
  validateString(obj.description, `${path}.description`, errors, false);

  if (obj.fields !== undefined && !Array.isArray(obj.fields)) {
    addError(errors, `${path}.fields`, `${path}.fields must be an array`, 'INVALID_TYPE');
    valid = false;
  }

  return valid;
}

function validateManifestAction(
  action: unknown,
  path: string,
  errors: ManifestValidationError[]
): action is ManifestAction {
  if (action === null || typeof action !== 'object') {
    addError(errors, path, `${path} must be an object`, 'INVALID_TYPE');
    return false;
  }

  const obj = action as Record<string, unknown>;
  let valid = true;

  if (!validateString(obj.id, `${path}.id`, errors)) {
    valid = false;
  }
  if (!validateString(obj.name, `${path}.name`, errors)) {
    valid = false;
  }
  if (!validateString(obj.description, `${path}.description`, errors)) {
    valid = false;
  }

  if (obj.category !== undefined) {
    validateEnum(obj.category, `${path}.category`, VALID_ACTION_CATEGORIES, errors);
  }

  if (obj.parameters !== undefined && !Array.isArray(obj.parameters)) {
    addError(errors, `${path}.parameters`, `${path}.parameters must be an array`, 'INVALID_TYPE');
    valid = false;
  }

  return valid;
}

function validateComponentGroup(
  group: unknown,
  path: string,
  errors: ManifestValidationError[]
): group is ComponentGroup {
  if (group === null || typeof group !== 'object') {
    addError(errors, path, `${path} must be an object`, 'INVALID_TYPE');
    return false;
  }

  const obj = group as Record<string, unknown>;
  let valid = true;

  if (!validateString(obj.id, `${path}.id`, errors)) {
    valid = false;
  }
  if (!validateString(obj.label, `${path}.label`, errors)) {
    valid = false;
  }
  validateString(obj.description, `${path}.description`, errors, false);

  if (!Array.isArray(obj.componentIds)) {
    addError(
      errors,
      `${path}.componentIds`,
      `${path}.componentIds is required and must be an array`,
      'REQUIRED'
    );
    valid = false;
  }

  return valid;
}

// =============================================================================
// Main Validator
// =============================================================================

/**
 * Validates a dashboard manifest and returns all validation errors.
 *
 * @param value - The value to validate as a manifest
 * @returns Validation result with errors and the manifest if valid
 */
export function validateManifest(value: unknown): ManifestValidationResult {
  const errors: ManifestValidationError[] = [];

  // Check if value is an object
  if (value === null || value === undefined || typeof value !== 'object') {
    addError(errors, '', 'Manifest must be an object', 'INVALID_TYPE');
    return { valid: false, errors };
  }

  const obj = value as Record<string, unknown>;

  // Validate required fields
  validateString(obj.name, 'name', errors);
  validateString(obj.version, 'version', errors);
  validateString(obj.description, 'description', errors);

  // Validate optional string fields
  validateString(obj.author, 'author', errors, false);
  validateString(obj.lastUpdated, 'lastUpdated', errors, false);
  validateString(obj.aiInstructions, 'aiInstructions', errors, false);

  // Validate capabilityLevel
  validateEnum(obj.capabilityLevel, 'capabilityLevel', VALID_CAPABILITY_LEVELS, errors);

  // Validate glossary
  if (obj.glossary !== undefined) {
    if (!validateArray(obj.glossary, 'glossary', errors)) {
      // Error already added
    } else if (Array.isArray(obj.glossary)) {
      for (let i = 0; i < obj.glossary.length; i++) {
        validateGlossaryEntry(obj.glossary[i], `glossary[${i}]`, errors);
      }
    }
  }

  // Validate navigation
  if (obj.navigation !== undefined) {
    if (!validateArray(obj.navigation, 'navigation', errors)) {
      // Error already added
    } else if (Array.isArray(obj.navigation)) {
      for (let i = 0; i < obj.navigation.length; i++) {
        validateManifestNavigationNode(obj.navigation[i], `navigation[${i}]`, errors);
      }
    }
  }

  // Validate pages
  if (obj.pages !== undefined) {
    if (!validateArray(obj.pages, 'pages', errors)) {
      // Error already added
    } else if (Array.isArray(obj.pages)) {
      for (let i = 0; i < obj.pages.length; i++) {
        validateManifestPage(obj.pages[i], `pages[${i}]`, errors);
      }
    }
  }

  // Validate dataSources
  if (obj.dataSources !== undefined) {
    if (!validateArray(obj.dataSources, 'dataSources', errors)) {
      // Error already added
    } else if (Array.isArray(obj.dataSources)) {
      for (let i = 0; i < obj.dataSources.length; i++) {
        validateManifestDataSource(obj.dataSources[i], `dataSources[${i}]`, errors);
      }
    }
  }

  // Validate actions
  if (obj.actions !== undefined) {
    if (!validateArray(obj.actions, 'actions', errors)) {
      // Error already added
    } else if (Array.isArray(obj.actions)) {
      for (let i = 0; i < obj.actions.length; i++) {
        validateManifestAction(obj.actions[i], `actions[${i}]`, errors);
      }
    }
  }

  // Validate componentGroups
  if (obj.componentGroups !== undefined) {
    if (!validateArray(obj.componentGroups, 'componentGroups', errors)) {
      // Error already added
    } else if (Array.isArray(obj.componentGroups)) {
      for (let i = 0; i < obj.componentGroups.length; i++) {
        validateComponentGroup(obj.componentGroups[i], `componentGroups[${i}]`, errors);
      }
    }
  }

  if (errors.length === 0) {
    return {
      valid: true,
      errors: [],
      manifest: value as DashboardManifest,
    };
  }

  return { valid: false, errors };
}
