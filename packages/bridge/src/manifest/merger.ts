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
 * Collects all manifest components from all pages into a map by ID.
 */
function collectManifestComponents(
  manifest: DashboardManifest
): Map<string, ManifestComponent> {
  const map = new Map<string, ManifestComponent>();

  if (manifest.pages) {
    for (const page of manifest.pages) {
      if (page.components) {
        for (const component of page.components) {
          map.set(component.id, component);
        }
      }
    }
  }

  return map;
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
 * @param manifestComponent - The manifest component data
 * @returns Merged component descriptor
 */
export function mergeComponent(
  discovered: ComponentDescriptor,
  manifestComponent: ManifestComponent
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

  return merged;
}

/**
 * Merges discovered components with manifest metadata.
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
  const discoveredIds = new Set(discovered.map((c) => c.id));
  const result: ComponentDescriptor[] = [];

  // Merge discovered components with manifest data
  for (const component of discovered) {
    const manifestComponent = manifestComponents.get(component.id);
    if (manifestComponent) {
      result.push(mergeComponent(component, manifestComponent));
    } else {
      result.push(component);
    }
  }

  // Add manifest-only components (not discovered)
  for (const [id, manifestComponent] of manifestComponents) {
    if (!discoveredIds.has(id)) {
      // Create a component descriptor from manifest-only data
      const manifestOnlyComponent: ComponentDescriptor = {
        id: manifestComponent.id,
        type: manifestComponent.type ?? 'unknown',
        label: manifestComponent.label,
        selector: '', // No selector since it wasn't discovered
        metadata: {
          manifestOnly: true,
        },
      };

      if (manifestComponent.description !== undefined) {
        manifestOnlyComponent.description = manifestComponent.description;
      }

      if (manifestComponent.dataBinding !== undefined) {
        manifestOnlyComponent.dataBinding = manifestComponent.dataBinding;
      }

      result.push(manifestOnlyComponent);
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
