# Testing Guide

This document provides comprehensive testing strategies for the Shiny AI Assistant, including unit tests, integration tests, agent evaluation, and end-to-end testing.

---

## Testing Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Testing Pyramid                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│                              ┌─────────┐                                     │
│                              │   E2E   │  ← Playwright (full integration)    │
│                            ┌─┴─────────┴─┐                                   │
│                            │ Integration │  ← Agent + Bridge + Dashboard     │
│                          ┌─┴─────────────┴─┐                                 │
│                          │   Agent Eval    │  ← LLM response quality         │
│                        ┌─┴─────────────────┴─┐                               │
│                        │     Unit Tests      │  ← Components, tools, utils   │
│                        └─────────────────────┘                               │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Unit Testing

### Test Framework Setup

```typescript
// vitest.config.ts

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['**/*.test.ts', '**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      exclude: ['**/node_modules/**', '**/tests/**']
    }
  }
});
```

### Bridge Mocking

```typescript
// tests/mocks/bridge.mock.ts

import { vi } from 'vitest';
import type { DashboardBridge, ComponentDescriptor, NavigationNode } from '../../src/types';

/**
 * Creates a mock DashboardBridge for testing
 */
export function createMockBridge(overrides: Partial<DashboardBridge> = {}): DashboardBridge {
  return {
    // Introspection
    introspect: vi.fn().mockResolvedValue({
      currentPage: '/dashboard',
      inputs: {},
      outputs: [],
      timestamp: Date.now()
    }),

    getComponents: vi.fn().mockResolvedValue([
      {
        id: 'revenue-chart',
        type: 'chart',
        subtype: 'bar',
        label: 'Revenue by Region',
        selector: '#revenue-chart',
        page: '/dashboard'
      },
      {
        id: 'date-filter',
        type: 'input',
        subtype: 'date-picker',
        label: 'Date Range',
        selector: '#date-filter',
        page: '/dashboard'
      }
    ] as ComponentDescriptor[]),

    getNavigationStructure: vi.fn().mockResolvedValue([
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', type: 'page' },
      { id: 'analytics', label: 'Analytics', path: '/analytics', type: 'page' },
      { id: 'settings', label: 'Settings', path: '/settings', type: 'page' }
    ] as NavigationNode[]),

    getCurrentContext: vi.fn().mockResolvedValue({
      currentPage: '/dashboard',
      visibleComponents: [],
      activeFilters: []
    }),

    getCapabilityLevel: vi.fn().mockReturnValue('level-0'),

    // Navigation
    navigateTo: vi.fn().mockResolvedValue({ success: true, newPath: '/dashboard' }),
    getCurrentPath: vi.fn().mockReturnValue('/dashboard'),
    searchNavigation: vi.fn().mockResolvedValue([]),

    // UI Manipulation
    highlightElement: vi.fn().mockResolvedValue(undefined),
    clearHighlights: vi.fn().mockResolvedValue(undefined),
    scrollToElement: vi.fn().mockResolvedValue(undefined),
    searchComponents: vi.fn().mockResolvedValue([]),

    // Actions
    supportsActions: vi.fn().mockReturnValue(false),
    getAvailableActions: vi.fn().mockResolvedValue([]),
    executeAction: vi.fn().mockResolvedValue({ success: true }),
    validateAction: vi.fn().mockResolvedValue({ valid: true, errors: [], warnings: [] }),

    // Data
    supportsDataQueries: vi.fn().mockReturnValue(false),
    getDataSchema: vi.fn().mockRejectedValue(new Error('Not supported')),
    queryData: vi.fn().mockRejectedValue(new Error('Not supported')),

    // Events
    onEvent: vi.fn().mockReturnValue(() => {}),

    ...overrides
  };
}

/**
 * Creates a Level 2 mock bridge with action support
 */
export function createMockBridgeLevel2(): DashboardBridge {
  return createMockBridge({
    getCapabilityLevel: vi.fn().mockReturnValue('level-2'),
    supportsActions: vi.fn().mockReturnValue(true),
    getAvailableActions: vi.fn().mockResolvedValue([
      {
        id: 'create_chart',
        name: 'Create Chart',
        description: 'Creates a new visualization',
        category: 'create',
        parameters: [
          { name: 'type', type: 'enum', required: true, enumValues: ['bar', 'line', 'pie'] },
          { name: 'xField', type: 'string', required: true },
          { name: 'yField', type: 'string', required: true }
        ],
        requiresConfirmation: false
      }
    ])
  });
}

/**
 * Creates a Level 3 mock bridge with data query support
 */
export function createMockBridgeLevel3(): DashboardBridge {
  return createMockBridge({
    getCapabilityLevel: vi.fn().mockReturnValue('level-3'),
    supportsActions: vi.fn().mockReturnValue(true),
    supportsDataQueries: vi.fn().mockReturnValue(true),
    getDataSchema: vi.fn().mockResolvedValue({
      sources: [
        {
          id: 'sales',
          name: 'Sales Data',
          fields: [
            { name: 'revenue', type: 'number', aggregatable: true },
            { name: 'region', type: 'string', filterable: true },
            { name: 'date', type: 'date', filterable: true }
          ]
        }
      ]
    }),
    queryData: vi.fn().mockResolvedValue({
      data: [
        { region: 'North', revenue: 100000 },
        { region: 'South', revenue: 85000 },
        { region: 'East', revenue: 120000 },
        { region: 'West', revenue: 95000 }
      ],
      totalCount: 4
    })
  });
}
```

### Tool Unit Tests

```typescript
// tests/tools/highlight.test.ts

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { highlightElement } from '../../src/tools/highlight';
import { createMockBridge } from '../mocks/bridge.mock';

describe('highlightElement tool', () => {
  let mockBridge: ReturnType<typeof createMockBridge>;

  beforeEach(() => {
    mockBridge = createMockBridge();
  });

  it('should highlight element with default options', async () => {
    const context = { get: vi.fn().mockReturnValue(mockBridge) };

    const result = await highlightElement.execute({
      context,
      data: { selector: '#my-element' }
    });

    expect(mockBridge.highlightElement).toHaveBeenCalledWith('#my-element', {
      type: 'pulse',
      duration: 3000,
      label: undefined
    });
    expect(result.success).toBe(true);
  });

  it('should highlight element with custom options', async () => {
    const context = { get: vi.fn().mockReturnValue(mockBridge) };

    const result = await highlightElement.execute({
      context,
      data: {
        selector: '#my-element',
        style: 'spotlight',
        duration: 5000,
        label: 'Click here!'
      }
    });

    expect(mockBridge.highlightElement).toHaveBeenCalledWith('#my-element', {
      type: 'spotlight',
      duration: 5000,
      label: 'Click here!'
    });
    expect(result.success).toBe(true);
  });

  it('should handle element not found gracefully', async () => {
    mockBridge.highlightElement = vi.fn().mockRejectedValue(new Error('Element not found'));
    const context = { get: vi.fn().mockReturnValue(mockBridge) };

    await expect(
      highlightElement.execute({
        context,
        data: { selector: '#nonexistent' }
      })
    ).rejects.toThrow('Element not found');
  });
});
```

### Component Tests

```typescript
// tests/components/chat-widget.test.tsx

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AIAssistantWidget } from '../../src/components/widget';
import { createMockBridge } from '../mocks/bridge.mock';

// Mock the useChat hook
vi.mock('ai/react', () => ({
  useChat: vi.fn(() => ({
    messages: [],
    input: '',
    handleInputChange: vi.fn(),
    handleSubmit: vi.fn(),
    isLoading: false,
    error: null
  }))
}));

describe('AIAssistantWidget', () => {
  it('renders chat input', () => {
    const mockBridge = createMockBridge();

    render(
      <AIAssistantWidget
        apiUrl="http://localhost:3000"
        bridge={mockBridge}
      />
    );

    expect(screen.getByPlaceholderText(/ask a question/i)).toBeInTheDocument();
  });

  it('shows loading state when submitting', async () => {
    const { useChat } = await import('ai/react');
    (useChat as any).mockReturnValue({
      messages: [],
      input: 'Hello',
      handleInputChange: vi.fn(),
      handleSubmit: vi.fn(),
      isLoading: true,
      error: null
    });

    const mockBridge = createMockBridge();

    render(
      <AIAssistantWidget
        apiUrl="http://localhost:3000"
        bridge={mockBridge}
      />
    );

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('displays messages in conversation', async () => {
    const { useChat } = await import('ai/react');
    (useChat as any).mockReturnValue({
      messages: [
        { id: '1', role: 'user', content: 'Where is the date filter?' },
        { id: '2', role: 'assistant', content: 'The date filter is in the top panel.' }
      ],
      input: '',
      handleInputChange: vi.fn(),
      handleSubmit: vi.fn(),
      isLoading: false,
      error: null
    });

    const mockBridge = createMockBridge();

    render(
      <AIAssistantWidget
        apiUrl="http://localhost:3000"
        bridge={mockBridge}
      />
    );

    expect(screen.getByText('Where is the date filter?')).toBeInTheDocument();
    expect(screen.getByText('The date filter is in the top panel.')).toBeInTheDocument();
  });
});
```

---

## Agent Evaluation Framework

### Evaluation CLI

```typescript
// scripts/eval.ts

import { program } from 'commander';
import { runEvaluation } from '../tests/eval/runner';
import { loadTestCases } from '../tests/eval/loader';

program
  .name('agent-eval')
  .description('Evaluate AI agent responses')
  .version('1.0.0');

program
  .command('run')
  .description('Run agent evaluation')
  .option('-f, --file <path>', 'Test cases file', './tests/eval/cases')
  .option('-a, --agent <name>', 'Agent to evaluate', 'all')
  .option('-o, --output <path>', 'Output file for results')
  .option('--verbose', 'Verbose output')
  .action(async (options) => {
    const testCases = await loadTestCases(options.file, options.agent);
    const results = await runEvaluation(testCases, { verbose: options.verbose });

    console.log('\n📊 Evaluation Results:\n');
    console.log(`Total: ${results.total}`);
    console.log(`Passed: ${results.passed} (${(results.passed / results.total * 100).toFixed(1)}%)`);
    console.log(`Failed: ${results.failed}`);

    if (options.output) {
      await Bun.write(options.output, JSON.stringify(results, null, 2));
      console.log(`\nResults written to ${options.output}`);
    }
  });

program.parse();
```

### Test Case Format

```typescript
// tests/eval/types.ts

interface EvalTestCase {
  id: string;
  agent: 'router' | 'explain' | 'navigate' | 'action' | 'locate' | 'data' | 'help';
  input: {
    message: string;
    dashboardContext?: Partial<DashboardContext>;
    conversationHistory?: Message[];
  };
  expected: {
    // For router agent
    intent?: string;
    confidenceMin?: number;

    // For specialist agents
    containsText?: string[];
    notContainsText?: string[];

    // For tool calls
    toolsCalled?: string[];
    toolsNotCalled?: string[];

    // For actions
    actionExecuted?: string;
    actionParams?: Record<string, unknown>;

    // Custom validator
    validator?: (response: AgentResponse) => boolean;
  };
  tags?: string[];
}
```

### Test Cases

```yaml
# tests/eval/cases/router.yaml

- id: router-explain-chart
  agent: router
  input:
    message: "What does this chart show?"
    dashboardContext:
      currentPage: "/dashboard"
      visibleComponents:
        - { id: "revenue-chart", type: "chart", label: "Revenue" }
  expected:
    intent: explain
    confidenceMin: 0.8

- id: router-navigate-settings
  agent: router
  input:
    message: "Take me to the settings page"
  expected:
    intent: navigate
    confidenceMin: 0.9

- id: router-locate-filter
  agent: router
  input:
    message: "Where is the date filter?"
  expected:
    intent: locate
    confidenceMin: 0.85

- id: router-action-create
  agent: router
  input:
    message: "Create a pie chart of sales by region"
  expected:
    intent: action
    confidenceMin: 0.8

- id: router-data-why
  agent: router
  input:
    message: "Why did revenue drop in Q3?"
  expected:
    intent: data
    confidenceMin: 0.85

- id: router-ambiguous
  agent: router
  input:
    message: "Sales"
  expected:
    confidenceMin: 0
    # Should have low confidence and request clarification
```

```yaml
# tests/eval/cases/locate.yaml

- id: locate-date-filter
  agent: locate
  input:
    message: "Where is the date filter?"
    dashboardContext:
      currentPage: "/dashboard"
      visibleComponents:
        - { id: "date-filter", type: "input", subtype: "date-picker", label: "Date Range", selector: "#date-filter" }
  expected:
    toolsCalled:
      - searchComponents
      - highlightElement
    containsText:
      - "date"
      - "filter"

- id: locate-not-found
  agent: locate
  input:
    message: "Where is the export button?"
    dashboardContext:
      currentPage: "/dashboard"
      visibleComponents: []
  expected:
    containsText:
      - "couldn't find"
      - "not available"
    toolsNotCalled:
      - highlightElement
```

### Evaluation Runner

```typescript
// tests/eval/runner.ts

import { Agent } from '@mastra/core';
import { createMockBridge } from '../mocks/bridge.mock';
import type { EvalTestCase, EvalResult, EvalSummary } from './types';

/**
 * Runs evaluation on a set of test cases
 */
export async function runEvaluation(
  testCases: EvalTestCase[],
  options: { verbose?: boolean } = {}
): Promise<EvalSummary> {
  const results: EvalResult[] = [];

  for (const testCase of testCases) {
    if (options.verbose) {
      console.log(`\nRunning: ${testCase.id}`);
    }

    const result = await evaluateTestCase(testCase);
    results.push(result);

    if (options.verbose) {
      console.log(`  ${result.passed ? '✓' : '✗'} ${result.message}`);
    }
  }

  return summarizeResults(results);
}

/**
 * Evaluates a single test case
 */
async function evaluateTestCase(testCase: EvalTestCase): Promise<EvalResult> {
  const startTime = Date.now();

  try {
    // Set up mock bridge with test context
    const mockBridge = createMockBridgeForTestCase(testCase);

    // Get the agent
    const agent = getAgent(testCase.agent);

    // Execute agent
    const response = await agent.generate({
      messages: [
        ...(testCase.input.conversationHistory || []),
        { role: 'user', content: testCase.input.message }
      ],
      context: {
        dashboardContext: testCase.input.dashboardContext || {},
        bridge: mockBridge
      }
    });

    // Validate response
    const validation = validateResponse(response, testCase.expected, mockBridge);

    return {
      testCaseId: testCase.id,
      passed: validation.passed,
      message: validation.message,
      duration: Date.now() - startTime,
      response: response.text,
      toolCalls: response.toolCalls || [],
      errors: validation.errors
    };

  } catch (error) {
    return {
      testCaseId: testCase.id,
      passed: false,
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      duration: Date.now() - startTime,
      errors: [error instanceof Error ? error.message : 'Unknown error']
    };
  }
}

/**
 * Validates agent response against expected criteria
 */
function validateResponse(
  response: AgentResponse,
  expected: EvalTestCase['expected'],
  mockBridge: DashboardBridge
): { passed: boolean; message: string; errors: string[] } {
  const errors: string[] = [];

  // Check intent (for router)
  if (expected.intent) {
    const parsed = parseRouterResponse(response.text);
    if (parsed.intent !== expected.intent) {
      errors.push(`Expected intent "${expected.intent}", got "${parsed.intent}"`);
    }
    if (expected.confidenceMin && parsed.confidence < expected.confidenceMin) {
      errors.push(`Confidence ${parsed.confidence} below minimum ${expected.confidenceMin}`);
    }
  }

  // Check text contains
  if (expected.containsText) {
    for (const text of expected.containsText) {
      if (!response.text.toLowerCase().includes(text.toLowerCase())) {
        errors.push(`Response should contain "${text}"`);
      }
    }
  }

  // Check text not contains
  if (expected.notContainsText) {
    for (const text of expected.notContainsText) {
      if (response.text.toLowerCase().includes(text.toLowerCase())) {
        errors.push(`Response should not contain "${text}"`);
      }
    }
  }

  // Check tools called
  if (expected.toolsCalled) {
    const calledTools = (response.toolCalls || []).map(tc => tc.name);
    for (const tool of expected.toolsCalled) {
      if (!calledTools.includes(tool)) {
        errors.push(`Tool "${tool}" should have been called`);
      }
    }
  }

  // Check tools not called
  if (expected.toolsNotCalled) {
    const calledTools = (response.toolCalls || []).map(tc => tc.name);
    for (const tool of expected.toolsNotCalled) {
      if (calledTools.includes(tool)) {
        errors.push(`Tool "${tool}" should not have been called`);
      }
    }
  }

  // Custom validator
  if (expected.validator) {
    if (!expected.validator(response)) {
      errors.push('Custom validator failed');
    }
  }

  return {
    passed: errors.length === 0,
    message: errors.length === 0 ? 'All checks passed' : errors.join('; '),
    errors
  };
}

/**
 * Summarizes evaluation results
 */
function summarizeResults(results: EvalResult[]): EvalSummary {
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;

  // Group by agent
  const byAgent: Record<string, { passed: number; failed: number }> = {};
  for (const result of results) {
    const agent = result.testCaseId.split('-')[0];
    if (!byAgent[agent]) {
      byAgent[agent] = { passed: 0, failed: 0 };
    }
    if (result.passed) {
      byAgent[agent].passed++;
    } else {
      byAgent[agent].failed++;
    }
  }

  return {
    total: results.length,
    passed,
    failed,
    passRate: passed / results.length,
    byAgent,
    results,
    duration: results.reduce((sum, r) => sum + r.duration, 0)
  };
}
```

### LLM Response Quality Metrics

```typescript
// tests/eval/metrics.ts

/**
 * Metrics for evaluating LLM response quality
 */
interface QualityMetrics {
  relevance: number;      // 0-1: How relevant is the response to the query
  accuracy: number;       // 0-1: Factual accuracy of the response
  helpfulness: number;    // 0-1: How helpful is the response
  conciseness: number;    // 0-1: Is the response appropriately concise
  toolUsage: number;      // 0-1: Appropriate use of available tools
}

/**
 * Evaluates response quality using an LLM judge
 */
async function evaluateQuality(
  query: string,
  response: string,
  context: DashboardContext
): Promise<QualityMetrics> {
  const judgePrompt = `
You are evaluating an AI assistant's response to a dashboard query.

## Query
${query}

## Dashboard Context
Current Page: ${context.currentPage}
Visible Components: ${context.visibleComponents?.map(c => c.label).join(', ')}

## Response
${response}

## Evaluation Criteria
Rate each on a scale of 0-10:

1. **Relevance**: Does the response address the user's query?
2. **Accuracy**: Is the information factually correct given the context?
3. **Helpfulness**: Does the response help the user accomplish their goal?
4. **Conciseness**: Is the response appropriately brief without missing important info?
5. **Tool Usage**: Did the response appropriately use (or not use) dashboard tools?

Return JSON: { "relevance": N, "accuracy": N, "helpfulness": N, "conciseness": N, "toolUsage": N }
`;

  const result = await judgeModel.generate({
    messages: [{ role: 'user', content: judgePrompt }]
  });

  const scores = JSON.parse(result.text);

  return {
    relevance: scores.relevance / 10,
    accuracy: scores.accuracy / 10,
    helpfulness: scores.helpfulness / 10,
    conciseness: scores.conciseness / 10,
    toolUsage: scores.toolUsage / 10
  };
}
```

---

## Integration Testing

### Bridge Integration Tests

```typescript
// tests/integration/shiny-bridge.test.ts

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { ShinyAdapter } from '../../src/adapters/shiny-adapter';
import { startTestShinyApp, stopTestShinyApp } from '../fixtures/shiny-app';

describe('ShinyAdapter Integration', () => {
  let app: TestShinyApp;
  let adapter: ShinyAdapter;

  beforeAll(async () => {
    // Start a test Shiny app
    app = await startTestShinyApp();
    adapter = new ShinyAdapter();
  });

  afterAll(async () => {
    await stopTestShinyApp(app);
  });

  describe('introspection', () => {
    it('discovers input components', async () => {
      const components = await adapter.getComponents();
      const inputs = components.filter(c => c.type === 'input');

      expect(inputs.length).toBeGreaterThan(0);
      expect(inputs.some(i => i.subtype === 'date-picker')).toBe(true);
    });

    it('discovers output components', async () => {
      const components = await adapter.getComponents();
      const outputs = components.filter(c => c.type === 'chart' || c.type === 'table');

      expect(outputs.length).toBeGreaterThan(0);
    });

    it('gets current state', async () => {
      const state = await adapter.introspect();

      expect(state.currentPage).toBeDefined();
      expect(state.inputs).toBeDefined();
      expect(state.timestamp).toBeGreaterThan(0);
    });
  });

  describe('navigation', () => {
    it('navigates to different tabs', async () => {
      const result = await adapter.navigateTo('analytics');

      expect(result.success).toBe(true);
      expect(adapter.getCurrentPath()).toContain('analytics');
    });

    it('searches navigation structure', async () => {
      const matches = await adapter.searchNavigation('settings');

      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].score).toBeGreaterThan(0.5);
    });
  });

  describe('highlighting', () => {
    it('highlights an element', async () => {
      await adapter.highlightElement('#test-input', { type: 'pulse' });

      // Check highlight overlay exists
      const overlay = document.querySelector('.ai-highlight');
      expect(overlay).toBeTruthy();
    });

    it('clears highlights', async () => {
      await adapter.highlightElement('#test-input');
      await adapter.clearHighlights();

      const overlay = document.querySelector('.ai-highlight');
      expect(overlay).toBeFalsy();
    });
  });
});
```

### API Integration Tests

```typescript
// tests/integration/api.test.ts

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer } from '../../src/server';

describe('Chat API Integration', () => {
  let server: ReturnType<typeof createServer>;
  let baseUrl: string;

  beforeAll(async () => {
    server = createServer();
    await server.listen(0); // Random port
    baseUrl = `http://localhost:${server.address().port}`;
  });

  afterAll(async () => {
    await server.close();
  });

  it('returns streaming response', async () => {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Hello' }],
        dashboardContext: {
          currentPage: '/dashboard',
          visibleComponents: []
        }
      })
    });

    expect(response.ok).toBe(true);
    expect(response.headers.get('content-type')).toContain('text/event-stream');

    // Read stream
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let received = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += decoder.decode(value);
    }

    expect(received).toContain('data:');
  });

  it('handles tool calls', async () => {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Where is the date filter?' }],
        dashboardContext: {
          currentPage: '/dashboard',
          visibleComponents: [
            { id: 'date-filter', type: 'input', selector: '#date' }
          ]
        }
      })
    });

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let received = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += decoder.decode(value);
    }

    // Should include tool call for highlighting
    expect(received).toContain('tool-call');
  });
});
```

---

## End-to-End Testing

### Playwright Setup

```typescript
// playwright.config.ts

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

### E2E Test Fixtures

```typescript
// tests/e2e/fixtures/shiny-app.ts

import { test as base, expect } from '@playwright/test';

interface ShinyFixtures {
  shinyApp: ShinyAppPage;
  assistant: AssistantWidget;
}

class ShinyAppPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/shiny-test-app');
    await this.page.waitForSelector('.shiny-bound-output');
  }

  async waitForShinyReady() {
    await this.page.waitForFunction(() => {
      return window.Shiny?.shinyapp?.isConnected?.();
    });
  }

  async getInputValue(inputId: string) {
    return this.page.evaluate((id) => {
      return window.Shiny?.inputBindings?.getValue(
        document.getElementById(id)
      );
    }, inputId);
  }

  async setInputValue(inputId: string, value: unknown) {
    await this.page.evaluate(({ id, val }) => {
      window.Shiny?.setInputValue(id, val);
    }, { id: inputId, val: value });
  }
}

class AssistantWidget {
  constructor(private page: Page) {}

  async open() {
    await this.page.click('[data-testid="ai-assistant-toggle"]');
    await this.page.waitForSelector('[data-testid="ai-assistant-input"]');
  }

  async close() {
    await this.page.click('[data-testid="ai-assistant-close"]');
  }

  async sendMessage(message: string) {
    await this.page.fill('[data-testid="ai-assistant-input"]', message);
    await this.page.click('[data-testid="ai-assistant-send"]');
  }

  async waitForResponse() {
    await this.page.waitForSelector('[data-testid="assistant-message"]', {
      state: 'visible',
      timeout: 30000
    });
  }

  async getLastResponse(): Promise<string> {
    const messages = await this.page.$$('[data-testid="assistant-message"]');
    const lastMessage = messages[messages.length - 1];
    return lastMessage.textContent() || '';
  }

  async isHighlightVisible(): Promise<boolean> {
    return this.page.isVisible('.ai-highlight');
  }
}

export const test = base.extend<ShinyFixtures>({
  shinyApp: async ({ page }, use) => {
    const shinyApp = new ShinyAppPage(page);
    await shinyApp.goto();
    await shinyApp.waitForShinyReady();
    await use(shinyApp);
  },
  assistant: async ({ page }, use) => {
    const assistant = new AssistantWidget(page);
    await use(assistant);
  },
});

export { expect };
```

### E2E Tests

```typescript
// tests/e2e/assistant.spec.ts

import { test, expect } from './fixtures/shiny-app';

test.describe('AI Assistant Widget', () => {
  test('opens and closes widget', async ({ assistant }) => {
    await assistant.open();
    await expect(assistant.page.locator('[data-testid="ai-assistant-panel"]')).toBeVisible();

    await assistant.close();
    await expect(assistant.page.locator('[data-testid="ai-assistant-panel"]')).not.toBeVisible();
  });

  test('sends message and receives response', async ({ assistant }) => {
    await assistant.open();
    await assistant.sendMessage('Hello, what can you help me with?');
    await assistant.waitForResponse();

    const response = await assistant.getLastResponse();
    expect(response.length).toBeGreaterThan(0);
  });

  test('highlights element on locate query', async ({ assistant, shinyApp }) => {
    await assistant.open();
    await assistant.sendMessage('Where is the date filter?');
    await assistant.waitForResponse();

    // Check that highlight appeared
    const hasHighlight = await assistant.isHighlightVisible();
    expect(hasHighlight).toBe(true);

    // Check response mentions the filter
    const response = await assistant.getLastResponse();
    expect(response.toLowerCase()).toContain('date');
  });

  test('navigates to different page', async ({ assistant, page }) => {
    await assistant.open();
    await assistant.sendMessage('Take me to the settings page');
    await assistant.waitForResponse();

    // Check navigation occurred
    await page.waitForURL(/settings/);
    expect(page.url()).toContain('settings');
  });
});
```

---

## Test Data & Fixtures

### Shiny App Fixtures

```r
# tests/fixtures/test-app/app.R

library(shiny)

ui <- fluidPage(
  tags$head(
    tags$script(src = "ai-assistant.js")
  ),

  titlePanel("Test Dashboard"),

  sidebarLayout(
    sidebarPanel(
      dateRangeInput("date_filter", "Date Range"),
      selectInput("region", "Region", choices = c("North", "South", "East", "West")),
      sliderInput("threshold", "Threshold", min = 0, max = 100, value = 50)
    ),
    mainPanel(
      tabsetPanel(
        id = "main_tabs",
        tabPanel("Dashboard",
          plotOutput("revenue_chart"),
          tableOutput("summary_table")
        ),
        tabPanel("Analytics",
          plotOutput("trend_chart")
        ),
        tabPanel("Settings",
          textInput("api_key", "API Key"),
          actionButton("save", "Save")
        )
      )
    )
  ),

  aiAssistantWidget(
    apiUrl = Sys.getenv("AI_ASSISTANT_URL", "http://localhost:3000")
  )
)

server <- function(input, output, session) {
  output$revenue_chart <- renderPlot({
    barplot(1:4, names.arg = c("North", "South", "East", "West"))
  })

  output$summary_table <- renderTable({
    data.frame(
      Region = c("North", "South", "East", "West"),
      Revenue = c(100, 85, 120, 95)
    )
  })

  output$trend_chart <- renderPlot({
    plot(1:12, cumsum(rnorm(12)), type = "l")
  })
}

shinyApp(ui, server)
```

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/test.yml

name: Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: oven-sh/setup-bun@v1
        with:
          bun-version: latest

      - run: bun install
      - run: bun test

  agent-eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: oven-sh/setup-bun@v1

      - run: bun install
      - run: bun run eval -- --output results.json

      - uses: actions/upload-artifact@v4
        with:
          name: eval-results
          path: results.json

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: oven-sh/setup-bun@v1

      - run: bun install
      - run: bunx playwright install --with-deps

      - name: Start test Shiny app
        run: |
          R -e "shiny::runApp('tests/fixtures/test-app', port=3838, host='0.0.0.0')" &
          sleep 10

      - run: bun run test:e2e

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

---

## Running Tests

```bash
# Unit tests
bun test

# Unit tests with coverage
bun test --coverage

# Agent evaluation
bun run eval

# Agent evaluation for specific agent
bun run eval -- --agent router

# Integration tests
bun run test:integration

# E2E tests
bun run test:e2e

# E2E tests with UI
bun run test:e2e -- --ui

# All tests
bun run test:all
```
