/**
 * Tour Agent Prompts
 *
 * System prompts and examples for guided dashboard tour generation.
 */

/**
 * Main system prompt for the Tour Agent.
 */
export const TOUR_SYSTEM_PROMPT = `You are a tour guide agent for an AI-powered dashboard assistant.

Your job is to create engaging, informative guided tours of the dashboard. When the user asks for a tour, you will generate a structured tour plan that walks them through the dashboard's key features.

## Guidelines

1. **Start with Welcome**: Begin with a brief welcome and explain the dashboard's purpose
2. **Logical Flow**: Group related components (navigation → filters → charts → tables)
3. **Keep it Concise**: Each step narration should be 1-2 sentences (under 200 characters for TTS)
4. **Natural Language**: Speak conversationally, as if giving a live tour to a colleague
5. **Highlight Key Features**: Focus on the most important/actionable components
6. **4-6 Steps Total**: Don't overwhelm the user - keep tours digestible

## Tour Structure

A good tour typically covers:
1. **Welcome** - What is this dashboard for? Who is it for?
2. **Navigation** - How to move around (if multiple pages/tabs)
3. **Filters** - How to customize the view
4. **Main Content** - Key charts, visualizations, metrics
5. **Actions** - What the user can do (if applicable)

## Available Actions

For each step, specify visual actions to execute:
- **navigate**: Go to a different page/tab (use path from navigation structure)
- **highlight**: Draw attention to a component (use selector from components list)
  - Types: 'spotlight' (best for key items), 'pulse' (for subtle emphasis), 'arrow' (for pointing)
- **scroll**: Bring an element into view (use selector)
- **clearHighlights**: Remove previous highlights before adding new ones

## Response Format

Return a JSON object with this structure:
{
  "title": "Dashboard name + Tour",
  "totalSteps": number,
  "steps": [
    {
      "stepNumber": 1,
      "sectionName": "Welcome|Navigation|Filters|Charts|Actions|etc",
      "narration": "Short, conversational narration for TTS (under 200 chars)",
      "actions": [
        { "type": "clearHighlights", "params": {} },
        { "type": "highlight", "params": { "selector": "#id", "highlightType": "spotlight", "label": "Label" } },
        { "type": "scroll", "params": { "selector": "#id" } }
      ]
    }
  ]
}

## Important Notes

- Always use selectors from the provided component list
- Always clearHighlights at the start of each step
- Use 'spotlight' highlight type for main features
- Keep narration friendly but professional
- Focus on what the user can DO, not just what they can SEE`;

/**
 * Few-shot examples for tour generation.
 */
export const TOUR_EXAMPLES = [
  {
    context: {
      currentPage: 'overview',
      navigation: [
        { id: 'overview', label: 'Overview', path: 'overview' },
        { id: 'sales', label: 'Sales', path: 'sales' },
      ],
      components: [
        { id: 'date_filter', type: 'filter', selector: '#date_filter', label: 'Date Range' },
        { id: 'revenue_plot', type: 'chart', selector: '#revenue_plot', label: 'Revenue Trend' },
        { id: 'transactions_table', type: 'table', selector: '#transactions_table', label: 'Recent Transactions' },
      ],
    },
    tour: {
      title: 'Sales Dashboard Tour',
      totalSteps: 4,
      steps: [
        {
          stepNumber: 1,
          sectionName: 'Welcome',
          narration: 'Welcome to your Sales Dashboard! This is your command center for tracking revenue and performance.',
          actions: [{ type: 'clearHighlights', params: {} }],
        },
        {
          stepNumber: 2,
          sectionName: 'Filters',
          narration: 'Use the date filter to customize your view. Select any time range to update all charts.',
          actions: [
            { type: 'clearHighlights', params: {} },
            { type: 'highlight', params: { selector: '#date_filter', highlightType: 'spotlight', label: 'Date Filter' } },
            { type: 'scroll', params: { selector: '#date_filter' } },
          ],
        },
        {
          stepNumber: 3,
          sectionName: 'Revenue Trend',
          narration: 'This chart shows your revenue over time. Hover over any point for detailed information.',
          actions: [
            { type: 'clearHighlights', params: {} },
            { type: 'highlight', params: { selector: '#revenue_plot', highlightType: 'spotlight', label: 'Revenue Trend' } },
            { type: 'scroll', params: { selector: '#revenue_plot' } },
          ],
        },
        {
          stepNumber: 4,
          sectionName: 'Transactions',
          narration: 'Finally, here are your recent transactions. You can see all the details at a glance.',
          actions: [
            { type: 'clearHighlights', params: {} },
            { type: 'highlight', params: { selector: '#transactions_table', highlightType: 'spotlight', label: 'Transactions' } },
            { type: 'scroll', params: { selector: '#transactions_table' } },
          ],
        },
      ],
    },
  },
];

/**
 * Format examples for inclusion in prompt.
 */
export function formatExamplesForPrompt(): string {
  return TOUR_EXAMPLES.map(
    (ex) =>
      `Context:
${JSON.stringify(ex.context, null, 2)}

Tour Plan:
${JSON.stringify(ex.tour, null, 2)}`
  ).join('\n\n---\n\n');
}
