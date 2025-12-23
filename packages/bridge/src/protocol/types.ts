/**
 * Core type definitions for the Dashboard Bridge Protocol.
 * These types define the contract between the AI assistant and any dashboard platform.
 */

// =============================================================================
// Capability Levels
// =============================================================================

/**
 * Capability levels supported by the bridge.
 * - level-0: Basic introspection, navigation, highlighting (no config needed)
 * - level-1: Enhanced metadata via dashboard manifest
 * - level-2: Action execution (requires server-side handlers)
 * - level-3: Deep data integration (requires data API)
 */
export type CapabilityLevel = 'level-0' | 'level-1' | 'level-2' | 'level-3';

// =============================================================================
// Dashboard State
// =============================================================================

/**
 * Snapshot of the current dashboard state.
 */
export interface DashboardState {
  /** Current page/route path */
  currentPage: string;
  /** Active input values (filters, selections) */
  inputs: Record<string, InputValue>;
  /** Visible output components */
  outputs: OutputDescriptor[];
  /** Current user context if available */
  user?: UserContext;
  /** Timestamp of state capture */
  timestamp: number;
}

/**
 * Represents an input component's current state.
 */
export interface InputValue {
  /** Unique identifier */
  id: string;
  /** Input type */
  type: 'select' | 'slider' | 'text' | 'date' | 'checkbox' | 'radio' | 'custom';
  /** Current value */
  value: unknown;
  /** Human-readable label */
  label?: string;
}

/**
 * Describes an output component (chart, table, etc.).
 */
export interface OutputDescriptor {
  /** Unique identifier */
  id: string;
  /** Output type */
  type: 'plot' | 'table' | 'text' | 'html' | 'image' | 'custom';
  /** Whether the output is currently visible */
  visible: boolean;
  /** Parent container ID */
  container?: string;
}

/**
 * User context for personalization and permissions.
 */
export interface UserContext {
  /** User identifier */
  id?: string;
  /** User role */
  role?: string;
  /** Granted permissions */
  permissions?: string[];
}

// =============================================================================
// Component Types
// =============================================================================

/**
 * Categories of UI components.
 */
export type ComponentType =
  | 'chart'
  | 'table'
  | 'filter'
  | 'input'
  | 'button'
  | 'text'
  | 'container'
  | 'navigation'
  | 'modal'
  | 'unknown';

/**
 * Describes a UI component in the dashboard.
 */
export interface ComponentDescriptor {
  /** Unique identifier */
  id: string;
  /** Component category */
  type: ComponentType;
  /** More specific type (e.g., 'bar-chart', 'dropdown') */
  subtype?: string;
  /** Human-readable label */
  label?: string;
  /** Description of purpose/function */
  description?: string;
  /** CSS selector to locate element */
  selector: string;
  /** Page/route where component exists */
  page?: string;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
  /** Child components */
  children?: ComponentDescriptor[];
  /** Data binding information */
  dataBinding?: {
    source: string;
    fields: string[];
  };
}

/**
 * Result of a component search operation.
 */
export interface ComponentMatch {
  /** Matched component */
  component: ComponentDescriptor;
  /** Relevance score (0-1) */
  score: number;
  /** Explanation of why this matched */
  matchReason: string;
}

// =============================================================================
// Navigation Types
// =============================================================================

/**
 * A node in the navigation tree (page, tab, section).
 */
export interface NavigationNode {
  /** Unique identifier */
  id: string;
  /** Display label */
  label: string;
  /** Navigation path/URL */
  path: string;
  /** Node type */
  type: 'page' | 'tab' | 'section' | 'modal';
  /** Parent node ID */
  parent?: string;
  /** Child nodes */
  children?: NavigationNode[];
  /** Icon identifier */
  icon?: string;
  /** Description for AI context */
  description?: string;
}

/**
 * Result of a navigation operation.
 */
export interface NavigationResult {
  /** Whether navigation succeeded */
  success: boolean;
  /** New path after navigation */
  newPath?: string;
  /** Error message if failed */
  error?: string;
}

/**
 * Result of a navigation search operation.
 */
export interface NavigationMatch {
  /** Matched navigation node */
  node: NavigationNode;
  /** Relevance score (0-1) */
  score: number;
  /** Type of match */
  matchType: 'exact' | 'fuzzy' | 'partial';
}

// =============================================================================
// UI Manipulation Types
// =============================================================================

/**
 * Types of highlight effects.
 */
export type HighlightType = 'pulse' | 'outline' | 'spotlight' | 'arrow' | 'tooltip';

/**
 * Options for highlighting an element.
 */
export interface HighlightOptions {
  /** Visual style */
  type: HighlightType;
  /** Highlight color (CSS color value) */
  color?: string;
  /** Duration in ms (0 = persistent until cleared) */
  duration?: number;
  /** Text label to show */
  label?: string;
  /** Position of label */
  labelPosition?: 'top' | 'bottom' | 'left' | 'right';
}

// =============================================================================
// Action Types (Level 2)
// =============================================================================

/**
 * Describes an available action that can be executed.
 */
export interface ActionDescriptor {
  /** Unique action identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Description of what the action does */
  description: string;
  /** Action category */
  category: 'create' | 'update' | 'delete' | 'navigate' | 'configure';
  /** Parameters schema */
  parameters: ActionParameterSchema[];
  /** Required capability level */
  requiredLevel: CapabilityLevel;
  /** Whether action requires user confirmation */
  requiresConfirmation: boolean;
}

/**
 * Schema for an action parameter.
 */
export interface ActionParameterSchema {
  /** Parameter name */
  name: string;
  /** Parameter type */
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'enum';
  /** Whether parameter is required */
  required: boolean;
  /** Description for AI understanding */
  description: string;
  /** Allowed values for enum type */
  enumValues?: string[];
  /** Default value */
  default?: unknown;
}

/**
 * A request to execute an action.
 */
export interface DashboardAction {
  /** Action type ID */
  type: string;
  /** Action parameters */
  params: Record<string, unknown>;
  /** Optional target component */
  targetComponent?: string;
}

/**
 * Result of action execution.
 */
export interface ActionResult {
  /** Whether action succeeded */
  success: boolean;
  /** Success message */
  message?: string;
  /** Error message if failed */
  error?: string;
  /** Result data */
  data?: unknown;
  /** ID of created element (if action created something) */
  createdId?: string;
  /** Whether confirmation is still needed */
  requiresConfirmation?: boolean;
  /** Confirmation message to show user */
  confirmationMessage?: string;
}

/**
 * Result of action validation.
 */
export interface ValidationResult {
  /** Whether action is valid */
  valid: boolean;
  /** Validation errors */
  errors: ValidationError[];
  /** Validation warnings */
  warnings: ValidationWarning[];
}

/**
 * A validation error.
 */
export interface ValidationError {
  /** Field with error */
  field: string;
  /** Error message */
  message: string;
  /** Error code */
  code: string;
}

/**
 * A validation warning.
 */
export interface ValidationWarning {
  /** Field with warning */
  field: string;
  /** Warning message */
  message: string;
}

// =============================================================================
// Data Types (Level 3)
// =============================================================================

/**
 * Schema describing available data sources.
 */
export interface DataSchema {
  /** Available data sources */
  sources: DataSourceDescriptor[];
  /** Relationships between sources */
  relationships?: DataRelationship[];
}

/**
 * Describes a data source.
 */
export interface DataSourceDescriptor {
  /** Source identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Description */
  description?: string;
  /** Available fields */
  fields: DataFieldDescriptor[];
}

/**
 * Describes a field in a data source.
 */
export interface DataFieldDescriptor {
  /** Field name */
  name: string;
  /** Data type */
  type: 'string' | 'number' | 'date' | 'boolean' | 'array' | 'object';
  /** Description */
  description?: string;
  /** Possible values for categorical fields */
  possibleValues?: string[];
  /** Value range for numeric fields */
  range?: { min: number; max: number };
  /** Whether field can be filtered */
  filterable?: boolean;
  /** Whether field can be aggregated */
  aggregatable?: boolean;
}

/**
 * Describes a relationship between data sources.
 */
export interface DataRelationship {
  /** Source side of relationship */
  from: { source: string; field: string };
  /** Target side of relationship */
  to: { source: string; field: string };
  /** Relationship cardinality */
  type: 'one-to-one' | 'one-to-many' | 'many-to-many';
}

/**
 * A data query request.
 */
export interface DataQuery {
  /** Data source to query */
  source: string;
  /** Fields to select */
  select: string[];
  /** Filter conditions */
  filters?: QueryFilter[];
  /** Group by fields */
  groupBy?: string[];
  /** Order by specifications */
  orderBy?: QueryOrderBy[];
  /** Maximum rows to return */
  limit?: number;
  /** Rows to skip */
  offset?: number;
  /** Aggregation functions */
  aggregations?: QueryAggregation[];
}

/**
 * A filter condition.
 */
export interface QueryFilter {
  /** Field to filter */
  field: string;
  /** Comparison operator */
  operator:
    | 'eq'
    | 'neq'
    | 'gt'
    | 'lt'
    | 'gte'
    | 'lte'
    | 'in'
    | 'nin'
    | 'contains'
    | 'between';
  /** Filter value */
  value: unknown;
}

/**
 * Order by specification.
 */
export interface QueryOrderBy {
  /** Field to order by */
  field: string;
  /** Sort direction */
  direction: 'asc' | 'desc';
}

/**
 * Aggregation function specification.
 */
export interface QueryAggregation {
  /** Field to aggregate */
  field: string;
  /** Aggregation function */
  function: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'distinct';
  /** Result alias */
  alias?: string;
}

/**
 * Result of a data query.
 */
export interface DataResult {
  /** Query result rows */
  data: Record<string, unknown>[];
  /** Total count (before limit) */
  totalCount?: number;
  /** Error message if query failed */
  error?: string;
  /** Query metadata */
  metadata?: {
    executionTime: number;
    queryPlan?: string;
  };
}

// =============================================================================
// Event Types
// =============================================================================

/**
 * Types of dashboard events.
 */
export type DashboardEventType =
  | 'navigation'
  | 'input-change'
  | 'output-update'
  | 'error'
  | 'resize';

/**
 * A dashboard event.
 */
export interface DashboardEvent {
  /** Event type */
  type: DashboardEventType;
  /** Event timestamp */
  timestamp: number;
  /** Event-specific data */
  data: unknown;
}

/**
 * Event handler function.
 */
export type EventHandler = (event: DashboardEvent) => void;

/**
 * Function to unsubscribe from events.
 */
export type Unsubscribe = () => void;

// =============================================================================
// Context Types
// =============================================================================

/**
 * Current dashboard context for AI awareness.
 */
export interface DashboardContext {
  /** Current page/route */
  currentPage: string;
  /** Currently visible components */
  visibleComponents: ComponentDescriptor[];
  /** Active filter states */
  activeFilters: Array<{
    id: string;
    value: unknown;
    label?: string;
  }>;
}
