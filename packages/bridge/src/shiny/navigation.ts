/**
 * Shiny Navigation Detection
 *
 * Utilities for detecting and navigating Shiny tab structures
 * including tabsetPanel, navlistPanel, navbarPage, and shinydashboard.
 */

import type { NavigationNode } from '../protocol/types';
import { setInputValue } from './bindings';

// =============================================================================
// Types
// =============================================================================

/**
 * Types of Shiny navigation patterns.
 */
export type ShinyNavigationType = 'tabset' | 'navlist' | 'navbar' | 'sidebar' | 'none';

// =============================================================================
// Navigation Type Detection
// =============================================================================

/**
 * Detects the primary navigation type used in the page.
 *
 * @returns The detected navigation type
 */
export function detectNavigationType(): ShinyNavigationType {
  // Check for shinydashboard sidebar
  if (document.querySelector('.main-sidebar .sidebar-menu')) {
    return 'sidebar';
  }

  // Check for bslib sidebar layout
  if (document.querySelector('.bslib-sidebar-layout')) {
    return 'sidebar';
  }

  // Check for navbarPage
  if (document.querySelector('.navbar')) {
    return 'navbar';
  }

  // Check for navlistPanel (nav-stacked with well)
  if (document.querySelector('.nav.nav-stacked.well')) {
    return 'navlist';
  }

  // Check for tabsetPanel (nav-tabs or nav-pills)
  if (document.querySelector('.nav.nav-tabs') || document.querySelector('.nav.nav-pills')) {
    return 'tabset';
  }

  return 'none';
}

// =============================================================================
// Navigation Discovery
// =============================================================================

/**
 * Extracts tab nodes from a nav element.
 */
function extractTabNodes(navElement: Element): NavigationNode[] {
  const nodes: NavigationNode[] = [];
  const tabLinks = navElement.querySelectorAll('a[data-toggle="tab"], a[data-bs-toggle="tab"]');

  for (const link of tabLinks) {
    const value = link.getAttribute('data-value');
    if (!value) continue;

    // Get label from link text (excluding icon text)
    let label = '';
    const span = link.querySelector('span');
    if (span) {
      label = span.textContent?.trim() || '';
    } else {
      label = link.textContent?.trim() || value;
    }

    const node: NavigationNode = {
      id: value,
      label,
      path: value,
      type: 'tab',
    };

    // Check for nested tabsets in the corresponding pane
    const pane = document.getElementById(value) || document.querySelector(`[data-value="${value}"].tab-pane`);
    if (pane) {
      const nestedNav = pane.querySelector('.nav.nav-tabs, .nav.nav-pills');
      if (nestedNav) {
        const children = extractTabNodes(nestedNav);
        if (children.length > 0) {
          node.children = children;
        }
      }
    }

    nodes.push(node);
  }

  return nodes;
}

/**
 * Discovers shinydashboard menu items.
 */
function discoverSidebarMenu(): NavigationNode[] {
  const nodes: NavigationNode[] = [];
  const menu = document.querySelector('.sidebar-menu');

  if (!menu) return nodes;

  const menuItems = menu.querySelectorAll(':scope > li > a[data-toggle="tab"], :scope > li > a[data-bs-toggle="tab"]');

  for (const link of menuItems) {
    const value = link.getAttribute('data-value');
    if (!value) continue;

    let label = '';
    const span = link.querySelector('span');
    if (span) {
      label = span.textContent?.trim() || '';
    } else {
      label = link.textContent?.trim() || value;
    }

    const node: NavigationNode = {
      id: value,
      label,
      path: value,
      type: 'page',
    };

    // Check for icon
    const icon = link.querySelector('i');
    if (icon) {
      const iconClass = Array.from(icon.classList).find((c) => c.startsWith('fa-'));
      if (iconClass) {
        node.icon = iconClass.replace('fa-', '');
      }
    }

    nodes.push(node);
  }

  return nodes;
}

/**
 * Discovers all navigation nodes in the page.
 *
 * @returns Array of top-level navigation nodes
 */
export function discoverNavigation(): NavigationNode[] {
  const navType = detectNavigationType();

  switch (navType) {
    case 'sidebar': {
      // Try shinydashboard first
      const sidebarNodes = discoverSidebarMenu();
      if (sidebarNodes.length > 0) {
        return sidebarNodes;
      }
      // Fall through to tabset for bslib
      break;
    }

    case 'navbar': {
      const navbar = document.querySelector('.navbar-nav');
      if (navbar) {
        return extractTabNodes(navbar);
      }
      break;
    }

    case 'navlist': {
      const navlist = document.querySelector('.nav.nav-stacked.well');
      if (navlist) {
        return extractTabNodes(navlist);
      }
      break;
    }

    case 'tabset': {
      // Find the first top-level tabset
      const nav = document.querySelector('.nav.nav-tabs, .nav.nav-pills');
      if (nav) {
        return extractTabNodes(nav);
      }
      break;
    }

    case 'none':
    default:
      break;
  }

  // Also look for any tabsets as fallback
  const fallbackNav = document.querySelector('.nav.nav-tabs, .nav.nav-pills');
  if (fallbackNav) {
    return extractTabNodes(fallbackNav);
  }

  return [];
}

// =============================================================================
// Current Tab Detection
// =============================================================================

/**
 * Gets the currently active tab path.
 *
 * @returns The active tab value, or empty string if none
 */
export function getCurrentTab(): string {
  // Check for active tab in navs
  const activeLink = document.querySelector(
    '.nav li.active > a[data-toggle="tab"], ' +
    '.nav li.active > a[data-bs-toggle="tab"], ' +
    '.sidebar-menu li.active > a[data-value]'
  );

  if (activeLink) {
    return activeLink.getAttribute('data-value') || '';
  }

  // Check for active tab pane
  const activePane = document.querySelector('.tab-pane.active[data-value]');
  if (activePane) {
    return activePane.getAttribute('data-value') || '';
  }

  return '';
}

// =============================================================================
// Tab Input ID Discovery
// =============================================================================

/**
 * Finds the Shiny input ID for a tabset containing the given element.
 *
 * @param element - An element within the tabset
 * @returns The tabset input ID, or undefined
 */
export function findTabInputId(element: Element): string | undefined {
  // Check if element itself has data-tabsetid
  if (element.hasAttribute('data-tabsetid')) {
    return element.getAttribute('data-tabsetid') || undefined;
  }

  // Look for nav with data-tabsetid
  const nav = element.closest('.nav[data-tabsetid]');
  if (nav) {
    return nav.getAttribute('data-tabsetid') || undefined;
  }

  // Look in parent tabbable container
  const tabbable = element.closest('.tabbable');
  if (tabbable) {
    const navWithId = tabbable.querySelector('.nav[data-tabsetid]');
    if (navWithId) {
      return navWithId.getAttribute('data-tabsetid') || undefined;
    }
  }

  return undefined;
}

// =============================================================================
// Tab Navigation
// =============================================================================

/**
 * Programmatically navigates to a tab.
 *
 * @param path - The tab path (can be nested like "parent/child")
 * @returns Promise that resolves to true if navigation succeeded
 */
export async function navigateToTab(path: string): Promise<boolean> {
  // Split path for nested navigation
  const parts = path.split('/');
  const targetValue = parts[0];

  // Find the tab link with this value
  const link = document.querySelector(
    `a[data-toggle="tab"][data-value="${targetValue}"], ` +
    `a[data-bs-toggle="tab"][data-value="${targetValue}"]`
  );

  if (!link) {
    return false;
  }

  // Find the tabset input ID
  const tabInputId = findTabInputId(link);

  if (!tabInputId) {
    // Try to click the tab directly as fallback
    if (link instanceof HTMLElement) {
      link.click();
      return true;
    }
    return false;
  }

  // Use Shiny.setInputValue to switch tabs
  setInputValue(tabInputId, targetValue, { priority: 'event' });

  // If there are nested parts, navigate to them after a short delay
  if (parts.length > 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const nestedPath = parts.slice(1).join('/');
    return navigateToTab(nestedPath);
  }

  return true;
}
