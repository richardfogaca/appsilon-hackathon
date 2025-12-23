# Sales Analytics Dashboard

A comprehensive demo dashboard showcasing all features of the Shiny AI Assistant.

## Overview

This dashboard demonstrates all four capability levels of the Shiny AI Assistant:

| Level | Capability | Examples |
|-------|-----------|----------|
| **Level 0** | Discovery & Navigation | Find components, navigate tabs, highlight elements |
| **Level 1** | Explanation & Context | Define terms, explain charts, describe current state |
| **Level 2** | Actions & Modifications | Update filters, set date ranges, reset state |
| **Level 3** | Data Analysis | Query data, aggregate metrics, analyze trends |

## Prerequisites

### R Packages

```r
install.packages(c(
  "shiny",
  "bslib",
  "dplyr",
  "lubridate",
  "plotly",
  "DT",
  "jsonlite",
  "bsicons",
  "devtools"
))
```

### Backend Server

The AI assistant requires the backend server to be running:

```bash
cd ../../packages/server
pnpm install
pnpm dev
```

The server runs on `http://localhost:3001` by default.

## Running the Dashboard

```bash
cd examples/demo-dashboard
Rscript -e "shiny::runApp()"
```

Or with a specific port:

```bash
Rscript -e "shiny::runApp(port=3838)"
```

## Demo Scenarios

### Level 0: Discovery & Navigation

Try these prompts with the AI assistant:

- "Where is the date filter?"
- "Go to regional analysis"
- "Show me the revenue chart"
- "What tabs are available?"

### Level 1: Explanation & Context

- "What does ARR mean?"
- "What does this chart show?"
- "Explain the churn metric"
- "What filters are active?"

### Level 2: Actions & Modifications

- "Filter to EMEA region"
- "Set date range to Q3 2024"
- "Show only Enterprise customers"
- "Reset all filters"

### Level 3: Data Analysis

- "What's our total revenue?"
- "Top 5 customers by revenue"
- "Average deal size by region"
- "Compare Q3 vs Q2 sales"

## Dashboard Structure

```
demo-dashboard/
├── app.R                    # Main Shiny application
├── global.R                 # Global setup and data loading
├── modules/
│   ├── mod_overview.R       # Executive overview page
│   ├── mod_regional.R       # Regional analysis page
│   ├── mod_details.R        # Transaction details page
│   └── mod_data_explorer.R  # Data explorer page (Level 3)
├── components/
│   ├── kpi_card.R           # Reusable KPI card component
│   └── chart_helpers.R      # Chart utility functions
├── data/
│   ├── sample_sales.rds     # Sales transaction data
│   ├── sample_customers.rds # Customer account data
│   └── generate_data.R      # Script to regenerate data
├── www/
│   └── custom.css           # Custom styling
└── dashboard-manifest.yaml  # AI metadata and glossary
```

## Sample Data

The dashboard includes realistic sample data:

- **1,000 transactions** across 2024
- **200 customers** across 4 regions
- **3 product tiers**: Enterprise, Pro, Starter
- **3 customer segments**: Enterprise, SMB, Startup
- **12 sales representatives**

To regenerate the sample data:

```r
source("data/generate_data.R")
```

## Dashboard Manifest

The `dashboard-manifest.yaml` file provides:

- **Glossary**: Business term definitions (ARR, MRR, Churn, etc.)
- **Navigation**: Page descriptions for AI understanding
- **Components**: Detailed component metadata
- **Actions**: Available AI actions with parameters
- **Data Sources**: Schema information for data queries

## Action Handlers

The dashboard implements these AI action handlers:

| Action | Description |
|--------|-------------|
| `navigate_to` | Switch to a specific page |
| `set_filter` | Apply a filter value |
| `set_date_range` | Set the date range filter |
| `reset_filters` | Clear all active filters |
| `get_filters` | Get current filter state |
| `query_data` | Execute a data query (Level 3) |
| `get_summary` | Get summary statistics |

## Customization

### Adding New Actions

Add handlers in `app.R`:

```r
aiAssistantHandler(session, handlers = list(
  my_custom_action = function(params) {
    # Your action logic here
    list(success = TRUE, message = "Action completed")
  }
))
```

### Extending the Manifest

Update `dashboard-manifest.yaml` to add:

- New glossary terms
- Additional component metadata
- Custom action definitions

## Troubleshooting

### Widget not appearing

1. Ensure the R package is built: `cd ../../packages/r-shiny && R CMD build .`
2. Check that `devtools::load_all()` succeeds in global.R

### AI not responding

1. Verify the backend server is running on port 3001
2. Check browser console for WebSocket connection errors
3. Ensure the API URL in `aiAssistantWidget()` is correct

### Data not loading

1. Verify `.rds` files exist in `data/` directory
2. Regenerate data with `source("data/generate_data.R")`
