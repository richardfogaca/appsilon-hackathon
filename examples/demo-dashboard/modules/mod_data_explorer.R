# Data Explorer Module
# Advanced data querying interface for Level 3 AI capabilities

# Generate SQL-equivalent string from query parameters
generate_sql_equivalent <- function(metric, group_by, sort_order, limit) {
  select_clause <- switch(metric,
    "total_arr" = "SUM(arr) AS total_arr",
    "count" = "COUNT(*) AS count",
    "avg_arr" = "AVG(arr) AS avg_arr",
    "total_mrr" = "SUM(mrr) AS total_mrr",
    "SUM(arr) AS total_arr"
  )

  if (group_by == "none") {
    group_clause <- ""
    select_cols <- select_clause
  } else if (group_by == "month") {
    group_clause <- "GROUP BY DATE_TRUNC('month', date)"
    select_cols <- paste0("DATE_TRUNC('month', date) AS month, ", select_clause)
  } else {
    group_clause <- paste0("GROUP BY ", group_by)
    select_cols <- paste0(group_by, ", ", select_clause)
  }

  order_col <- switch(metric,
    "total_arr" = "total_arr",
    "count" = "count",
    "avg_arr" = "avg_arr",
    "total_mrr" = "total_mrr",
    "total_arr"
  )
  order_clause <- paste0("ORDER BY ", order_col, " ", toupper(sort_order))

  paste0(
    "SELECT ", select_cols, "\n",
    "FROM sales_data\n",
    "WHERE date BETWEEN [start_date] AND [end_date]\n",
    if (group_clause != "") paste0(group_clause, "\n") else "",
    order_clause, "\n",
    "LIMIT ", limit
  )
}

mod_data_explorer_ui <- function(id) {
  ns <- NS(id)

  tagList(
    # Query Builder Card
    card(
      id = ns("query_builder"),
      card_header("Query Builder"),
      card_body(
        layout_columns(
          col_widths = c(4, 4, 4),
          selectInput(
            ns("metric"),
            "Metric",
            choices = c(
              "Total ARR" = "total_arr",
              "Transaction Count" = "count",
              "Average Deal Size" = "avg_arr",
              "Total MRR" = "total_mrr"
            )
          ),
          selectInput(
            ns("group_by"),
            "Group By",
            choices = c(
              "None" = "none",
              "Region" = "region",
              "Product" = "product",
              "Segment" = "segment",
              "Sales Rep" = "sales_rep",
              "Month" = "month"
            )
          ),
          selectInput(
            ns("sort_order"),
            "Sort",
            choices = c(
              "Descending" = "desc",
              "Ascending" = "asc"
            )
          )
        ),
        layout_columns(
          col_widths = c(6, 6),
          numericInput(
            ns("limit"),
            "Limit Results",
            value = 10,
            min = 1,
            max = 100
          ),
          actionButton(
            ns("run_query"),
            "Run Query",
            class = "btn-primary mt-4",
            icon = icon("play")
          )
        )
      )
    ),

    # Results
    layout_columns(
      col_widths = c(6, 6),
      card(
        id = ns("query_results_table"),
        card_header("Query Results"),
        card_body(
          DTOutput(ns("results_table"))
        )
      ),
      card(
        id = ns("query_results_chart"),
        card_header("Visualization"),
        card_body(
          plotlyOutput(ns("results_chart"), height = "350px")
        )
      )
    ),

    # AI Query Interface (for Level 3 demonstration)
    card(
      id = ns("ai_query_section"),
      card_header(
        tags$span(
          bsicons::bs_icon("robot"),
          " AI Data Query"
        )
      ),
      card_body(
        tags$p(
          class = "text-muted",
          "Ask the AI assistant questions about your data. Try prompts like:"
        ),
        tags$ul(
          class = "text-muted small",
          tags$li("\"What's our total revenue?\""),
          tags$li("\"Top 5 customers by ARR\""),
          tags$li("\"Average deal size by region\""),
          tags$li("\"Why did sales drop in Q3?\"")
        ),
        tags$hr(),
        tags$p(
          class = "small",
          "The AI can execute ",
          tags$code("queryData"),
          " actions to aggregate, filter, and analyze the underlying data."
        )
      )
    )
  )
}

mod_data_explorer_server <- function(id, filtered_data) {
  moduleServer(id, function(input, output, session) {
    ns <- session$ns

    # Query results reactive
    query_results <- eventReactive(input$run_query, {
      data <- filtered_data()

      # Add month column if needed
      if (input$group_by == "month") {
        data <- data |>
          mutate(month = floor_date(date, "month"))
      }

      # Build aggregation
      if (input$group_by == "none") {
        result <- data |>
          summarise(
            total_arr = sum(arr),
            count = n(),
            avg_arr = mean(arr),
            total_mrr = sum(mrr)
          )
      } else {
        group_col <- sym(input$group_by)
        result <- data |>
          group_by(!!group_col) |>
          summarise(
            total_arr = sum(arr),
            count = n(),
            avg_arr = mean(arr),
            total_mrr = sum(mrr),
            .groups = "drop"
          )
      }

      # Select metric and sort
      metric_col <- sym(input$metric)
      if (input$sort_order == "desc") {
        result <- result |> arrange(desc(!!metric_col))
      } else {
        result <- result |> arrange(!!metric_col)
      }

      # Apply limit
      result <- head(result, input$limit)

      result
    }, ignoreNULL = FALSE)

    # Generate SQL equivalent when query runs
    current_sql <- eventReactive(input$run_query, {
      generate_sql_equivalent(input$metric, input$group_by, input$sort_order, input$limit)
    }, ignoreNULL = FALSE)

    # Results Table
    output$results_table <- renderDT({
      req(query_results())
      data <- query_results()

      # Format numeric columns
      numeric_cols <- names(data)[sapply(data, is.numeric)]
      data <- data |>
        mutate(across(
          all_of(numeric_cols),
          ~ if (max(., na.rm = TRUE) > 1000) round(.) else round(., 2)
        ))

      datatable(
        data,
        options = list(
          pageLength = 10,
          dom = "t",
          ordering = FALSE
        ),
        rownames = FALSE,
        class = "compact stripe"
      ) |>
        formatCurrency(
          columns = intersect(c("total_arr", "avg_arr", "total_mrr"), names(data)),
          currency = "$",
          digits = 0
        )
    })

    # Results Chart
    output$results_chart <- renderPlotly({
      req(query_results())
      data <- query_results()

      if (input$group_by == "none" || nrow(data) == 1) {
        # Single value - show as gauge or big number
        metric_val <- data[[input$metric]][1]
        plot_ly(
          type = "indicator",
          mode = "number",
          value = metric_val,
          number = list(prefix = "$", valueformat = ",.0f"),
          domain = list(x = c(0, 1), y = c(0, 1))
        ) |>
          layout(
            margin = list(t = 50, b = 50, l = 50, r = 50)
          )
      } else {
        # Grouped - show bar chart
        group_col <- input$group_by
        metric_col <- input$metric

        if (group_col == "month") {
          # Time series - use line chart
          create_trend_chart(
            data,
            x = "month",
            y = metric_col,
            color = chart_colors$primary
          ) |>
            layout(
              xaxis = list(title = ""),
              yaxis = list(title = "", tickformat = ",.0f")
            )
        } else {
          # Categorical - use bar chart
          plot_ly(
            data,
            x = as.formula(paste0("~", group_col)),
            y = as.formula(paste0("~", metric_col)),
            type = "bar",
            marker = list(color = chart_colors$primary),
            hovertemplate = "<b>%{x}</b><br>$%{y:,.0f}<extra></extra>"
          ) |>
            plotly_layout_defaults() |>
            layout(
              xaxis = list(title = ""),
              yaxis = list(title = "", tickformat = ",.0f")
            )
        }
      }
    })

    # Return SQL for parent access
    list(
      sql_query = current_sql
    )
  })
}

# Note: execute_data_query is now provided by query_utils.R from the shinyAIAssistant package
# It handles filters, aggregations, ordering, and pagination with proper JSON output format
