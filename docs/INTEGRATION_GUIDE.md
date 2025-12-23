# Integration Guide

This guide walks you through integrating the AI Assistant into your Shiny dashboard, from basic drop-in usage to full action support.

---

## Quick Start (5 Minutes)

### Step 1: Install the Widget

```bash
# Install the npm package in your project (or use CDN)
npm install @appsilon/shiny-ai-assistant
```

### Step 2: Add to Your Shiny App

**Option A: Using the R Package**

```r
# Install R package
# remotes::install_github("appsilon/shinyAIAssistant")

library(shiny)
library(shinyAIAssistant)

ui <- fluidPage(
  titlePanel("My Dashboard"),

  # Your existing UI...
  sidebarLayout(
    sidebarPanel(...),
    mainPanel(...)
  ),

  # Add AI Assistant (one line!)
  aiAssistantWidget(apiUrl = "https://your-api.com/chat")
)

server <- function(input, output, session) {
  # Your existing server logic...
}

shinyApp(ui, server)
```

**Option B: Direct Script Include**

```html
<!-- In your UI, add before closing </body> -->
<script src="https://cdn.appsilon.com/shiny-ai-assistant/latest/bundle.js"></script>
<script>
  ShinyAIAssistant.init({
    apiUrl: 'https://your-api.com/chat'
  });
</script>
```

That's it! You now have a floating chat button in your dashboard.

---

## Configuration Options

```r
aiAssistantWidget(
  # Required: Your AI backend URL
  apiUrl = "https://your-api.com/chat",

  # Optional: Dashboard manifest for enhanced context
  manifest = "dashboard-manifest.yaml",

  # Optional: Enable server-side actions
  actionHandler = FALSE,

  # Optional: Visual customization
  theme = "auto",           # "light", "dark", "auto"
  position = "bottom-right", # "bottom-left", "bottom-right"
  buttonSize = "medium",     # "small", "medium", "large"

  # Optional: Feature toggles
  features = list(
    navigation = TRUE,      # Enable "take me to X" commands
    highlighting = TRUE,    # Enable "show me where X is"
    actions = FALSE,        # Enable "create chart" commands
    dataQueries = FALSE     # Enable "why did X drop" queries
  ),

  # Optional: Authorization
  auth = list(
    token = NULL,           # Bearer token for API
    sessionId = NULL        # Link to Shiny session
  )
)
```

---

## Level 1: Enhanced Context with Manifest

Provide a manifest file to give the AI richer understanding of your dashboard.

### Create `dashboard-manifest.yaml`

```yaml
# dashboard-manifest.yaml
name: "Sales Analytics Dashboard"
version: "1.0.0"
description: "Comprehensive sales analysis for the executive team"

# Document your pages
pages:
  - id: overview
    path: /
    title: "Overview"
    description: "High-level KPIs and executive summary"
    components:
      - id: revenue_kpi
        type: kpi-card
        label: "Total Revenue"
        description: "Year-to-date revenue across all regions"
        data_field: revenue.total

      - id: sales_trend
        type: line-chart
        label: "Sales Trend"
        description: "Monthly sales trajectory with forecast"
        data_fields:
          - date
          - actual_sales
          - forecasted_sales

  - id: regional
    path: /regional
    title: "Regional Analysis"
    description: "Performance breakdown by geographic region"
    components:
      - id: region_filter
        type: dropdown
        label: "Select Region"
        description: "Filter all charts to a specific region"

      - id: regional_map
        type: choropleth
        label: "Regional Performance Map"
        description: "Geographic visualization of sales density"

# Document your data fields
data_dictionary:
  - name: revenue
    type: numeric
    unit: USD
    description: "Total revenue in US dollars"

  - name: region
    type: categorical
    values: [AMER, EMEA, APAC, LATAM]
    description: "Geographic sales region"

  - name: product_category
    type: categorical
    values: [Software, Hardware, Services]
    description: "Primary product classification"

# Document available actions (for Level 2)
actions:
  - id: create_chart
    name: "Create Chart"
    description: "Create a new visualization"
    parameters:
      - name: chart_type
        type: enum
        values: [bar, line, pie, scatter]
        required: true
      - name: title
        type: string
        required: false

  - id: set_filter
    name: "Set Filter"
    description: "Apply a filter value"
    parameters:
      - name: filter_id
        type: string
        required: true
      - name: value
        type: any
        required: true

# Glossary for domain terms
glossary:
  ARR: "Annual Recurring Revenue - subscription revenue normalized to a 12-month period"
  MRR: "Monthly Recurring Revenue - subscription revenue for a single month"
  Churn: "Customer attrition - percentage of customers who stopped using the product"
  NPS: "Net Promoter Score - customer satisfaction metric ranging from -100 to +100"
```

### Reference in Your App

```r
aiAssistantWidget(
  apiUrl = "https://your-api.com/chat",
  manifest = "dashboard-manifest.yaml"  # Path relative to www/ or absolute
)
```

---

## Level 2: Enable Actions

Allow the AI to create charts, apply filters, and modify the dashboard.

### Step 1: Enable Action Handler

```r
ui <- fluidPage(
  aiAssistantWidget(
    apiUrl = "https://your-api.com/chat",
    manifest = "dashboard-manifest.yaml",
    actionHandler = TRUE  # Enable actions
  ),
  # ... rest of UI
)
```

### Step 2: Define Action Handlers in Server

```r
server <- function(input, output, session) {
  # Your existing logic...

  # Define what actions the AI can perform
  actions <- list(
    # Create a new chart
    create_chart = function(params, session) {
      chart_type <- params$chart_type
      title <- params$title %||% "New Chart"
      x_field <- params$x_field
      y_field <- params$y_field

      # Generate unique ID for new chart
      chart_id <- paste0("ai_chart_", as.integer(Sys.time()))

      # Create the chart (example with plotly)
      output[[chart_id]] <- renderPlotly({
        data <- get_data()  # Your data retrieval

        p <- switch(chart_type,
          "bar" = plot_ly(data, x = ~get(x_field), y = ~get(y_field), type = "bar"),
          "line" = plot_ly(data, x = ~get(x_field), y = ~get(y_field), type = "scatter", mode = "lines"),
          "pie" = plot_ly(data, labels = ~get(x_field), values = ~get(y_field), type = "pie"),
          plot_ly()  # fallback
        )

        p %>% layout(title = title)
      })

      # Insert into UI
      insertUI(
        selector = "#chart-container",
        where = "beforeEnd",
        ui = plotlyOutput(chart_id)
      )

      list(
        success = TRUE,
        message = paste("Created", chart_type, "chart:", title),
        createdId = chart_id
      )
    },

    # Apply a filter
    set_filter = function(params, session) {
      filter_id <- params$filter_id
      value <- params$value

      # Update the input value
      updateSelectInput(session, filter_id, selected = value)

      list(
        success = TRUE,
        message = paste("Set", filter_id, "to", value)
      )
    },

    # Clear all filters
    clear_filters = function(params, session) {
      # Reset all filter inputs to defaults
      updateSelectInput(session, "region_filter", selected = "All")
      updateDateRangeInput(session, "date_range",
                           start = Sys.Date() - 30,
                           end = Sys.Date())

      list(success = TRUE, message = "Cleared all filters")
    }
  )

  # Add metadata for AI context
  attr(actions$create_chart, "description") <- "Create a new visualization"
  attr(actions$create_chart, "category") <- "create"
  attr(actions$create_chart, "parameters") <- list(
    list(name = "chart_type", type = "enum", values = c("bar", "line", "pie"), required = TRUE),
    list(name = "title", type = "string", required = FALSE),
    list(name = "x_field", type = "string", required = TRUE),
    list(name = "y_field", type = "string", required = TRUE)
  )

  attr(actions$set_filter, "description") <- "Apply a filter value"
  attr(actions$set_filter, "category") <- "update"

  attr(actions$clear_filters, "description") <- "Reset all filters to defaults"
  attr(actions$clear_filters, "category") <- "update"
  attr(actions$clear_filters, "confirm") <- TRUE  # Require confirmation

  # Register handlers
  setupAIAssistantHandlers(session, actions)
}
```

### Action Confirmation Flow

For destructive or significant actions, the AI will ask for confirmation:

```
User: "Clear all my filters"
AI: "I'm about to reset all filters to their default values. This will:
     - Set Region to 'All'
     - Reset Date Range to last 30 days

     Should I proceed? [Yes] [No]"
User: [Clicks Yes]
AI: "Done! All filters have been reset."
```

---

## Level 3: Deep Data Integration

Enable the AI to answer analytical questions about your data.

### Step 1: Create Data API Endpoint

```r
# In your server.R or as a separate plumber API

#* Query data
#* @param source Data source name
#* @param select Fields to select (comma-separated)
#* @param filters JSON array of filter conditions
#* @param groupBy Group by field
#* @post /api/data/query
function(source, select = "", filters = "[]", groupBy = NULL) {
  # Parse parameters
  select_fields <- strsplit(select, ",")[[1]]
  filter_conditions <- jsonlite::fromJSON(filters)

  # Get base data
  data <- switch(source,
    "sales" = sales_data,
    "customers" = customer_data,
    stop("Unknown data source")
  )

  # Apply filters
  for (filter in filter_conditions) {
    data <- apply_filter(data, filter)
  }

  # Select fields
  if (length(select_fields) > 0 && select_fields[1] != "") {
    data <- data[, select_fields, drop = FALSE]
  }

  # Group if requested
  if (!is.null(groupBy)) {
    data <- data %>%
      group_by(across(all_of(groupBy))) %>%
      summarise(across(where(is.numeric), sum))
  }

  list(
    data = data,
    totalCount = nrow(data)
  )
}

#* Get data schema
#* @get /api/data/schema
function() {
  list(
    sources = list(
      list(
        id = "sales",
        name = "Sales Data",
        fields = list(
          list(name = "date", type = "date"),
          list(name = "revenue", type = "number"),
          list(name = "region", type = "string", possibleValues = c("AMER", "EMEA", "APAC")),
          list(name = "product", type = "string")
        )
      )
    )
  )
}
```

### Step 2: Configure Widget for Data Access

```r
aiAssistantWidget(
  apiUrl = "https://your-api.com/chat",
  manifest = "dashboard-manifest.yaml",
  actionHandler = TRUE,
  features = list(
    dataQueries = TRUE
  ),
  dataApi = list(
    endpoint = "/api/data",
    auth = "same-session"  # Use same auth as main app
  )
)
```

---

## Deploying the AI Backend

### Option 1: Self-Hosted (Next.js + Mastra)

```bash
# Clone the backend template
git clone https://github.com/appsilon/shiny-ai-assistant-backend
cd shiny-ai-assistant-backend

# Configure
cp .env.example .env
# Edit .env with your OpenAI/Anthropic API key

# Deploy
npm install
npm run build
npm start
```

### Option 2: Appsilon Cloud (Coming Soon)

```r
aiAssistantWidget(
  apiUrl = "https://ai.appsilon.cloud/v1/chat",
  apiKey = Sys.getenv("APPSILON_AI_KEY")  # From Appsilon dashboard
)
```

---

## Security Best Practices

### 1. API Authentication

```r
# Pass session token to AI backend
aiAssistantWidget(
  apiUrl = "https://your-api.com/chat",
  auth = list(
    token = session$token,  # Your auth token
    userId = session$user$id
  )
)
```

### 2. Action Permissions

```r
# Define role-based permissions
action_permissions <- list(
  admin = c("create_chart", "set_filter", "clear_filters", "delete_chart"),
  analyst = c("create_chart", "set_filter", "clear_filters"),
  viewer = c("set_filter")  # Read-only users can only filter
)

# Check permissions in action handlers
actions$create_chart <- function(params, session) {
  user_role <- session$userData$role

  if (!"create_chart" %in% action_permissions[[user_role]]) {
    return(list(
      success = FALSE,
      error = "You don't have permission to create charts"
    ))
  }

  # ... proceed with action
}
```

### 3. Data Access Control

```r
# In your data API
function(source, select, filters, req) {
  # Get user from request
  user <- authenticate(req)

  # Check data access permissions
  allowed_sources <- get_allowed_sources(user$role)
  if (!source %in% allowed_sources) {
    stop("Access denied to data source")
  }

  # Filter data to user's scope
  data <- get_data(source)
  data <- apply_row_level_security(data, user)

  # ... continue
}
```

---

## Customizing the Widget Appearance

### CSS Customization

```css
/* Override default styles */
.ai-assistant-widget {
  --ai-primary-color: #your-brand-color;
  --ai-font-family: 'Your Font', sans-serif;
  --ai-border-radius: 12px;
}

.ai-assistant-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.ai-assistant-chat {
  max-height: 600px;
  width: 400px;
}
```

### Custom Button

```r
aiAssistantWidget(
  apiUrl = "https://your-api.com/chat",
  customButton = tags$button(
    class = "my-custom-ai-button",
    icon("robot"),
    "Ask AI"
  )
)
```

---

## Troubleshooting

### Widget Not Appearing

```r
# Check browser console for errors
# Verify API URL is accessible
# Ensure Shiny is loaded before widget script
```

### Actions Not Working

```r
# Verify actionHandler = TRUE
# Check setupAIAssistantHandlers is called
# Verify action names match between manifest and handlers
```

### Slow Responses

```r
# Check API latency
# Consider caching frequently-accessed data
# Use streaming responses for long generations
```

### Highlighting Not Working

```r
# Ensure elements have stable IDs
# Check z-index conflicts with existing CSS
# Verify highlight CSS is loaded
```

---

## Next Steps

- **API Reference:** Detailed documentation of all functions and parameters
- **Examples Repository:** Working examples for common dashboard patterns
- **Community Discord:** Get help and share your implementations
