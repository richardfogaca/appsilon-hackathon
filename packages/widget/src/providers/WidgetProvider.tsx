/**
 * WidgetProvider
 *
 * Combines all context providers needed by the widget.
 */

import React from 'react';
import { BridgeProvider, type BridgeProviderProps } from './BridgeProvider';

export interface WidgetProviderProps {
  children: React.ReactNode;
  bridgeConfig?: BridgeProviderProps['config'];
}

/**
 * Provider that wraps the widget with all necessary contexts.
 *
 * @example
 * ```tsx
 * import { WidgetProvider, AIAssistantWidget } from '@shiny-ai/widget';
 *
 * function App() {
 *   return (
 *     <WidgetProvider>
 *       <AIAssistantWidget apiUrl="/api/chat" />
 *     </WidgetProvider>
 *   );
 * }
 * ```
 */
export function WidgetProvider({
  children,
  bridgeConfig,
}: WidgetProviderProps): React.ReactElement {
  return (
    <BridgeProvider config={bridgeConfig}>
      {children}
    </BridgeProvider>
  );
}
