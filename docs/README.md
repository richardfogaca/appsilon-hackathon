# Shiny AI Assistant Documentation

A universal, embeddable AI assistant widget that enables natural language interaction with any Shiny dashboard.

## Documentation Index

| Document | Description |
|----------|-------------|
| [**ARCHITECTURE.md**](./ARCHITECTURE.md) | High-level system architecture, design principles, and component overview |
| [**COMPONENT_MAPPING.md**](./COMPONENT_MAPPING.md) | Detailed agent specifications, tools, and interaction patterns |
| [**BRIDGE_PROTOCOL.md**](./BRIDGE_PROTOCOL.md) | Platform abstraction layer specification and adapter implementations |
| [**INTEGRATION_GUIDE.md**](./INTEGRATION_GUIDE.md) | Step-by-step guide for integrating with Shiny dashboards |

## Quick Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         User Interface                               │
│                    (assistant-ui Chat Widget)                        │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      Agent Orchestration                             │
│                    (Mastra + AI SDK)                                 │
│                                                                      │
│   ┌─────────┐                                                        │
│   │ Router  │──┬──▶ Explain Agent (Q&A about dashboard)              │
│   │ (Gate)  │  ├──▶ Navigate Agent (Go to pages/tabs)                │
│   └─────────┘  ├──▶ Action Agent (Create/modify elements)            │
│                ├──▶ Locate Agent (Find and highlight UI)             │
│                ├──▶ Data Agent (Answer analytical questions)         │
│                └──▶ Help Agent (Guide and onboard users)             │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   Dashboard Bridge Protocol                          │
│             (Platform-agnostic abstraction layer)                    │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                ┌───────────────┼───────────────┐
                ▼               ▼               ▼
         ┌──────────┐    ┌──────────┐    ┌──────────┐
         │  Shiny   │    │ pyshiny  │    │  Future  │
         │ Adapter  │    │ Adapter  │    │ Adapters │
         └──────────┘    └──────────┘    └──────────┘
```

## Key Capabilities

| Feature | Description | Level |
|---------|-------------|-------|
| **Q&A** | Answer questions about charts, metrics, data | 0 |
| **Navigation** | "Take me to the sales dashboard" | 0 |
| **Element Location** | "Where is the date filter?" + highlight | 0 |
| **Enhanced Context** | Rich component descriptions via manifest | 1 |
| **Create/Modify** | "Create a bar chart of revenue by region" | 2 |
| **Filter Control** | "Set the region filter to EMEA" | 2 |
| **Data Insights** | "Why did sales drop in Q3?" | 3 |

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Widget** | assistant-ui | Chat interface components |
| **Agents** | Mastra | Multi-agent orchestration |
| **AI** | Vercel AI SDK | LLM integration, streaming |
| **Backend** | Next.js | API routes, edge runtime |
| **Bridge** | Custom Protocol | Dashboard abstraction |

## Project Status

- [x] Architecture design
- [x] Component specifications
- [x] Bridge protocol definition
- [ ] Widget implementation
- [ ] Agent development
- [ ] Shiny adapter
- [ ] Testing framework
- [ ] Documentation site

## Getting Started

See [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) for step-by-step setup instructions.

## Contributing

This project is in active development. See the main repository README for contribution guidelines.
