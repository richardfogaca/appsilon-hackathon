/**
 * Standalone entry point for R package
 *
 * This file creates a self-contained bundle that includes React
 * and exposes a global ShinyAIAssistant.init() function.
 */

import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { Widget } from './components/Widget';
import { WidgetProvider } from './providers/WidgetProvider';
import type { DashboardManifest, DataSchema } from '@shiny-ai/bridge';
import './styles/widget.css';

interface InitConfig {
  apiUrl: string;
  position?: 'bottom-right' | 'bottom-left';
  theme?: 'light' | 'dark' | 'auto';
  manifest?: DashboardManifest;
  enableActions?: boolean;
  enableDataQueries?: boolean;
  dataSchema?: DataSchema;
}

let root: Root | null = null;

function init(config: InitConfig): void {
  // Prevent double initialization
  if (root) {
    console.warn('ShinyAIAssistant already initialized');
    return;
  }

  console.log('[ShinyAIAssistant] Initializing with config:', {
    apiUrl: config.apiUrl,
    hasManifest: Boolean(config.manifest),
    enableActions: config.enableActions,
    enableDataQueries: config.enableDataQueries,
    manifestActions: config.manifest?.actions?.length ?? 0,
    dataSources: config.dataSchema?.sources?.length ?? 0,
  });

  // Create container
  const container = document.createElement('div');
  container.id = 'shiny-ai-assistant-root';
  document.body.appendChild(container);

  // Build bridge config from manifest and enableActions
  const bridgeConfig = {
    manifest: config.manifest,
    enableActions: config.enableActions ?? Boolean(config.manifest),
    enableDataQueries: config.enableDataQueries,
    dataSchema: config.dataSchema,
  };

  console.log('[ShinyAIAssistant] Bridge config:', {
    hasManifest: Boolean(bridgeConfig.manifest),
    enableActions: bridgeConfig.enableActions,
    enableDataQueries: bridgeConfig.enableDataQueries,
    hasDataSchema: Boolean(bridgeConfig.dataSchema?.sources?.length),
  });

  // Mount React app
  root = createRoot(container);
  root.render(
    <React.StrictMode>
      <WidgetProvider bridgeConfig={bridgeConfig}>
        <Widget
          apiUrl={config.apiUrl}
          position={config.position}
          theme={config.theme}
        />
      </WidgetProvider>
    </React.StrictMode>
  );
}

function destroy(): void {
  if (root) {
    root.unmount();
    root = null;
    const container = document.getElementById('shiny-ai-assistant-root');
    if (container) {
      container.remove();
    }
  }
}

// Expose to global scope for R package
declare global {
  interface Window {
    ShinyAIAssistant: {
      init: typeof init;
      destroy: typeof destroy;
    };
  }
}

window.ShinyAIAssistant = { init, destroy };
