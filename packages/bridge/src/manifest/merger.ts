/**
 * Manifest Merger
 *
 * Merges discovered components and navigation with manifest metadata.
 * Discovered data takes precedence for structural properties (type, selector),
 * while manifest provides semantic metadata (labels, descriptions, bindings).
 */

import type { ComponentDescriptor, NavigationNode } from '../protocol/types';
import type { DashboardManifest, ManifestComponent, ManifestNavigationNode } from './types';

// =============================================================================
// Helpers
// =============================================================================

/**
 * Manifest component with page ID attached.
 */
interface ManifestComponentWithPage extends ManifestComponent {
  pageId: string;
}

/**
 * Collects all manifest components from all pages into a map by ID.
 * Tracks which page each component belongs to for cross-page discovery.
 */
function collectManifestComponents(
  manifest: DashboardManifest
): Map<string, ManifestComponentWithPage> {
  const map = new Map<string, ManifestComponentWithPage>();

  if (manifest.pages) {
    for (const page of manifest.pages) {
      if (page.components) {
        for (const component of page.components) {
          map.set(component.id, { ...component, pageId: page.id });
        }
      }
    }
  }

  return map;
}

/**
 * Matches a discovered component ID to a manifest component.
 * Supports Shiny module namespacing where discovered IDs have format "namespace-componentId".
 *
 * @param discoveredId - The ID from the discovered component (e.g., "overview-revenue_chart")
 * @param manifestComponents - Map of manifest components by ID
 * @returns The matched manifest component or undefined
 *
 * @example
 * // Exact match
 * matchManifestComponent("revenue_chart", map) // matches manifest id "revenue_chart"
 *
 * // Namespace-aware match (Shiny modules)
 * matchManifestComponent("overview-revenue_chart", map) // matches manifest id "revenue_chart"
 */
function matchManifestComponent(
  discoveredId: string,
  manifestComponents: Map<string, ManifestComponentWithPage>
): ManifestComponentWithPage | undefined {
  // 1. Try exact match first
  if (manifestComponents.has(discoveredId)) {
    return manifestComponents.get(discoveredId);
  }

  // 2. Try namespace-aware suffix matching for Shiny modules
  // Shiny modules use format: "namespace-componentId" (e.g., "overview-revenue_chart")
  const separatorIndex = discoveredId.indexOf('-');
  if (separatorIndex > 0) {
    const suffix = discoveredId.substring(separatorIndex + 1);
    if (manifestComponents.has(suffix)) {
      return manifestComponents.get(suffix);
    }

    // Also try matching with underscores converted (e.g., "revenue_chart" vs "revenue-chart")
    // This handles potential naming convention differences
  }

  return undefined;
}

/**
 * Collects all manifest navigation nodes into a map by ID.
 * Handles nested navigation recursively.
 */
function collectManifestNavigation(
  nodes: ManifestNavigationNode[] | undefined
): Map<string, ManifestNavigationNode> {
  const map = new Map<string, ManifestNavigationNode>();

  if (!nodes) {
    return map;
  }

  function collect(nodeList: ManifestNavigationNode[]): void {
    for (const node of nodeList) {
      map.set(node.id, node);
      if (node.children) {
        collect(node.children);
      }
    }
  }

  collect(nodes);
  return map;
}

// =============================================================================
// Component Merging
// =============================================================================

/**
 * Merges a single discovered component with manifest component data.
 *
 * @param discovered - The discovered component
 * @param manifestComponent - The manifest component data (includes pageId)
 * @returns Merged component descriptor
 */
export function mergeComponent(
  discovered: ComponentDescriptor,
  manifestComponent: ManifestComponentWithPage
): ComponentDescriptor {
  const merged: ComponentDescriptor = {
    ...discovered,
  };

  // Apply manifest metadata, preferring manifest values when defined
  const label = manifestComponent.label ?? discovered.label;
  if (label !== undefined) {
    merged.label = label;
  }

  const description = manifestComponent.description ?? discovered.description;
  if (description !== undefined) {
    merged.description = description;
  }

  const dataBinding = manifestComponent.dataBinding ?? discovered.dataBinding;
  if (dataBinding !== undefined) {
    merged.dataBinding = dataBinding;
  }

  // Set page from manifest so agents know which page the component is on
  if (manifestComponent.pageId) {
    merged.page = manifestComponent.pageId;
  }

  return merged;
}

/**
 * Merges discovered components with manifest metadata.
 *
 * Uses namespace-aware matching to handle Shiny module IDs:
 * - Discovered ID "overview-revenue_chart" matches manifest ID "revenue_chart"
 * - Exact matches are preferred over namespace suffix matches
 *
 * @param discovered - Array of discovered components
 * @param manifest - The dashboard manifest
 * @returns Merged components with manifest metadata applied
 *
 * @example
 * ```typescript
 * const discovered = discoveryService.getComponents();
 * const enriched = mergeWithManifest(discovered, manifest);
 * // enriched now has labels, descriptions, and data bindings from manifest
 * ```
 */
export function mergeWithManifest(
  discovered: ComponentDescriptor[],
  manifest: DashboardManifest
): ComponentDescriptor[] {
  const manifestComponents = collectManifestComponents(manifest);
  const matchedManifestIds = new Set<string>();
  const result: ComponentDescriptor[] = [];

  // Merge discovered components with manifest data using namespace-aware matching
  for (const component of discovered) {
    const manifestComponent = matchManifestComponent(component.id, manifestComponents);
    if (manifestComponent) {
      result.push(mergeComponent(component, manifestComponent));
      matchedManifestIds.add(manifestComponent.id);
    } else {
      result.push(component);
    }
  }

  // Note: We intentionally do NOT add manifest-only components that weren't matched.
  // Components with empty selectors are unusable (filtered out by visibility checks).
  // If a manifest component wasn't discovered, it either:
  // 1. Has a namespace mismatch that our matching didn't handle
  // 2. Doesn't exist in the current page state
  // 3. Has a typo in the manifest
  //
  // In development, log unmatched manifest components for debugging:
  if (typeof console !== 'undefined' && manifestComponents.size > matchedManifestIds.size) {
    const unmatchedIds: string[] = [];
    for (const id of manifestComponents.keys()) {
      if (!matchedManifestIds.has(id)) {
        unmatchedIds.push(id);
      }
    }
    if (unmatchedIds.length > 0) {
      console.debug(
        `[ShinyAI] ${unmatchedIds.length} manifest component(s) not matched to discovered components:`,
        unmatchedIds,
        'This may indicate namespace mismatches or components not present on current page.'
      );
    }
  }

  return result;
}

// =============================================================================
// Navigation Merging
// =============================================================================

/**
 * Merges a single navigation node with manifest data.
 */
function mergeNavigationNode(
  discovered: NavigationNode,
  manifestNode: ManifestNavigationNode | undefined,
  manifestMap: Map<string, ManifestNavigationNode>
): NavigationNode {
  // Merge children recursively if present
  let mergedChildren: NavigationNode[] | undefined;
  if (discovered.children) {
    mergedChildren = discovered.children.map((child) => {
      const manifestChild = manifestMap.get(child.id);
      return mergeNavigationNode(child, manifestChild, manifestMap);
    });
  }

  const merged: NavigationNode = {
    ...discovered,
  };

  // Only set children if we have them
  if (mergedChildren !== undefined) {
    merged.children = mergedChildren;
  }

  if (!manifestNode) {
    return merged;
  }

  // Apply manifest metadata
  merged.label = manifestNode.label ?? discovered.label;

  const description = manifestNode.description ?? discovered.description;
  if (description !== undefined) {
    merged.description = description;
  }

  return merged;
}

/**
 * Merges discovered navigation with manifest metadata.
 *
 * @param discovered - Array of discovered navigation nodes
 * @param manifest - The dashboard manifest
 * @returns Merged navigation with manifest metadata applied
 */
export function mergeNavigation(
  discovered: NavigationNode[],
  manifest: DashboardManifest
): NavigationNode[] {
  const manifestNavigation = collectManifestNavigation(manifest.navigation);
  const discoveredIds = new Set<string>();

  // Collect all discovered IDs including nested ones
  function collectIds(nodes: NavigationNode[]): void {
    for (const node of nodes) {
      discoveredIds.add(node.id);
      if (node.children) {
        collectIds(node.children);
      }
    }
  }
  collectIds(discovered);

  const result: NavigationNode[] = [];

  // Merge discovered navigation with manifest data
  for (const node of discovered) {
    const manifestNode = manifestNavigation.get(node.id);
    result.push(mergeNavigationNode(node, manifestNode, manifestNavigation));
  }

  // Add manifest-only top-level navigation nodes
  if (manifest.navigation) {
    for (const manifestNode of manifest.navigation) {
      if (!discoveredIds.has(manifestNode.id)) {
        // Create a navigation node from manifest-only data
        const manifestOnlyNode: NavigationNode = {
          id: manifestNode.id,
          label: manifestNode.label,
          path: manifestNode.path,
          type: 'page', // Default type for manifest-only nodes
        };

        if (manifestNode.description !== undefined) {
          manifestOnlyNode.description = manifestNode.description;
        }

        result.push(manifestOnlyNode);
      }
    }
  }

  return result;
}
