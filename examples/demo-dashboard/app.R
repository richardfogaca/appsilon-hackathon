# Sales Analytics Dashboard
# Demonstrates all features of the Shiny AI Assistant

source("global.R")

# Define data sources for AI Level 3 queries
data_sources <- list(
  list(
    id = "sales",
    name = "Sales Transactions",
    description = "Sales transaction data including revenue, product, region, and customer information",
    fields = list(
      list(name = "transaction_id", type = "string", description = "Unique transaction identifier"),
      list(name = "date", type = "date", description = "Transaction date", filterable = TRUE),
      list(name = "customer_id", type = "string", description = "Customer identifier"),
      list(name = "company_name", type = "string", description = "Customer company name"),
      list(name = "region", type = "string", description = "Geographic region", filterable = TRUE,
           enumValues = c("North America", "EMEA", "APAC", "LATAM")),
      list(name = "segment", type = "string", description = "Customer segment", filterable = TRUE,
           enumValues = c("Enterprise", "SMB", "Startup")),
      list(name = "product", type = "string", description = "Product tier", filterable = TRUE,
           enumValues = c("Enterprise", "Pro", "Starter")),
      list(name = "arr", type = "number", description = "Annual Recurring Revenue in USD",
           aggregatable = TRUE),
      list(name = "mrr", type = "number", description = "Monthly Recurring Revenue in USD",
           aggregatable = TRUE),
      list(name = "sales_rep", type = "string", description = "Sales representative name")
    )
  )
)

# UI Definition
ui <- tagList(
  useShinyjs(),
  tags$head(
    tags$link(rel = "stylesheet", href = "custom.css")
  ),
  page_navbar(
    id = "main_nav",
    title = "Sales Analytics",
    theme = bs_theme(
      version = 5,
      bootswatch = "flatly",
      primary = "#0d6efd"
    ),
    fillable = TRUE,

    # Sidebar with global filters
    sidebar = sidebar(
      id = "filters_sidebar",
      title = "Filters",
      width = 280,

      dateRangeInput(
        "date_filter",
        "Date Range",
        start = DATE_MIN,
        end = DATE_MAX,
        min = DATE_MIN,
        max = DATE_MAX
      ),

      selectInput(
        "region_filter",
        "Region",
        choices = REGIONS,
        selected = "All"
      ),

      selectInput(
        "product_filter",
        "Product",
        choices = PRODUCTS,
        selected = "All"
      ),

      selectInput(
        "segment_filter",
        "Customer Segment",
        choices = SEGMENTS,
        selected = "All"
      ),

      tags$hr(),

      actionButton(
        "reset_filters",
        "Reset Filters",
        class = "btn-outline-secondary btn-sm w-100",
        icon = icon("rotate-left")
      ),

      downloadButton(
        "export_filtered_csv",
        "Export CSV",
        icon = icon("download"),
        class = "btn-primary btn-sm w-100 mt-2"
      )
    ),

    # Navigation Tabs
    nav_panel(
      title = "Overview",
      value = "overview",
      icon = icon("chart-line"),
      mod_overview_ui("overview")
    ),

    nav_panel(
      title = "Regional",
      value = "regional",
      icon = icon("globe"),
      mod_regional_ui("regional")
    ),

    nav_panel(
      title = "Details",
      value = "details",
      icon = icon("table"),
      mod_details_ui("details")
    ),

    nav_panel(
      title = "Data Explorer",
      value = "explorer",
      icon = icon("magnifying-glass-chart"),
      mod_data_explorer_ui("explorer")
    )
  ),
  # AI Assistant Widget (placed at page level, not in navbar)
  aiAssistantWidget(
    apiUrl = paste0(Sys.getenv("SHINY_AI_API_URL", "http://localhost:3000"), "/api/chat"),
    position = "bottom-right",
    theme = "auto",
    manifest = "dashboard-manifest.yaml",
    dataSources = data_sources,
    enableDataQueries = TRUE
  )
)

# Server Definition
server <- function(input, output, session) {
  # Reactive filtered data based on global filters
  filtered_data <- reactive({
    filter_sales_data(
      sales_data,
      date_range = input$date_filter,
      region = input$region_filter,
      product = input$product_filter,
      segment = input$segment_filter
    )
  })

  # Reset filters button
 observeEvent(input$reset_filters, {
    updateDateRangeInput(session, "date_filter", start = DATE_MIN, end = DATE_MAX)
    updateSelectInput(session, "region_filter", selected = "All")
    updateSelectInput(session, "product_filter", selected = "All")
    updateSelectInput(session, "segment_filter", selected = "All")
  })

  # Export CSV download handler
  output$export_filtered_csv <- downloadHandler(
    filename = function() {
      paste0("sales_data_", Sys.Date(), ".csv")
    },
    content = function(file) {
      data <- filtered_data() |>
        select(transaction_id, date, company_name, product, region, segment, arr, mrr, sales_rep)
      write.csv(data, file, row.names = FALSE)
    }
  )

  # Initialize modules
  mod_overview_server("overview", filtered_data)
  mod_regional_server("regional", filtered_data)
  mod_details_server("details", filtered_data)
  explorer_state <- mod_data_explorer_server("explorer", filtered_data)

  # AI Assistant Action Handlers (Level 2 capability)
  aiAssistantHandler(session, handlers = list(
    # Navigate to a specific tab
    navigate_to = function(params) {
      target <- params$target
      valid_tabs <- c("overview", "regional", "details", "explorer")

      if (target %in% valid_tabs) {
        nav_select("main_nav", target)
        list(success = TRUE, message = paste("Navigated to", target))
      } else {
        list(success = FALSE, error = paste("Unknown tab:", target))
      }
    },

    # Set a filter value
    set_filter = function(params) {
      filter_id <- params$filterId
      value <- params$value

      # Map filter IDs to input IDs
      valid_filters <- c("region_filter", "product_filter", "segment_filter")

      if (filter_id %in% valid_filters) {
        updateSelectInput(session, filter_id, selected = value)
        list(success = TRUE, message = paste("Filter", filter_id, "set to", value))
      } else {
        list(success = FALSE, error = paste("Unknown filter:", filter_id))
      }
    },

    # Set date range
    set_date_range = function(params) {
      start_date <- as.Date(params$start)
      end_date <- as.Date(params$end)

      if (is.na(start_date) || is.na(end_date)) {
        return(list(success = FALSE, error = "Invalid date format. Use YYYY-MM-DD format."))
      }

      # Validate dates are within allowed range (dateRangeInput has min/max constraints)
      if (start_date < DATE_MIN || start_date > DATE_MAX) {
        return(list(
          success = FALSE,
          error = paste0(
            "Start date ", start_date, " is outside the available data range. ",
            "Data is available from ", DATE_MIN, " to ", DATE_MAX, "."
          )
        ))
      }

      if (end_date < DATE_MIN || end_date > DATE_MAX) {
        return(list(
          success = FALSE,
          error = paste0(
            "End date ", end_date, " is outside the available data range. ",
            "Data is available from ", DATE_MIN, " to ", DATE_MAX, "."
          )
        ))
      }

      if (start_date > end_date) {
        return(list(success = FALSE, error = "Start date must be before end date."))
      }

      updateDateRangeInput(session, "date_filter", start = start_date, end = end_date)
      list(success = TRUE, message = paste("Date range set to", start_date, "-", end_date))
    },

    # Reset all filters
    reset_filters = function(params) {
      updateDateRangeInput(session, "date_filter", start = DATE_MIN, end = DATE_MAX)
      updateSelectInput(session, "region_filter", selected = "All")
      updateSelectInput(session, "product_filter", selected = "All")
      updateSelectInput(session, "segment_filter", selected = "All")
      list(success = TRUE, message = "All filters reset")
    },

    # Get current filter state
    get_filters = function(params) {
      list(
        success = TRUE,
        filters = list(
          date_range = list(
            start = as.character(input$date_filter[1]),
            end = as.character(input$date_filter[2])
          ),
          region = input$region_filter,
          product = input$product_filter,
          segment = input$segment_filter
        )
      )
    },

    # Query data (Level 3 capability)
    query_data = function(params) {
      message("[query_data] Received params: ", jsonlite::toJSON(params, auto_unbox = TRUE))

      # Get data source - for now we only have "sales"
      source_id <- params$source
      message("[query_data] source_id: ", source_id)

      # Use unfiltered sales_data to avoid issues with reactive context
      data <- sales_data
      message("[query_data] data rows: ", nrow(data))

      if (is.null(data)) {
        return(list(success = FALSE, error = paste("Unknown data source:", source_id)))
      }

      message("[query_data] Calling execute_data_query...")
      result <- execute_data_query(data, params)
      message("[query_data] Result: ", jsonlite::toJSON(result, auto_unbox = TRUE))
      result
    },

    # Get summary statistics
    get_summary = function(params) {
      data <- filtered_data()
      list(
        success = TRUE,
        summary = list(
          total_arr = sum(data$arr),
          total_mrr = sum(data$mrr),
          transaction_count = nrow(data),
          unique_customers = n_distinct(data$customer_id),
          avg_deal_size = mean(data$arr),
          date_range = list(
            start = as.character(min(data$date)),
            end = as.character(max(data$date))
          )
        )
      )
    },

    # Export filtered data to CSV - download is triggered by widget JS
    export_csv = function(params) {
      data <- filtered_data()
      list(
        success = TRUE,
        message = paste0(
          "Exporting ", nrow(data), " rows to CSV. ",
          "Your download should start automatically."
        ),
        row_count = nrow(data),
        columns = c("transaction_id", "date", "company_name", "product", "region", "segment", "arr", "mrr", "sales_rep")
      )
    },

    # Get current Data Explorer SQL query
    get_query_sql = function(params) {
      sql <- tryCatch(explorer_state$sql_query(), error = function(e) NULL)
      if (is.null(sql)) {
        list(
          success = TRUE,
          data = list(sql = NULL),
          message = "No query has been executed yet. Run a query in the Data Explorer tab first."
        )
      } else {
        list(
          success = TRUE,
          data = list(sql = sql),
          message = "SQL-equivalent query for the current Data Explorer results."
        )
      }
    }
  ))
}

# Run the app
shinyApp(ui, server)
