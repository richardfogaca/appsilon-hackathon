# Overview Page Module
# Displays KPIs and summary charts for executive overview

mod_overview_ui <- function(id) {
  ns <- NS(id)

  tagList(
    # KPI Cards Row
    layout_columns(
      col_widths = c(3, 3, 3, 3),
      uiOutput(ns("kpi_revenue")),
      uiOutput(ns("kpi_mrr")),
      uiOutput(ns("kpi_customers")),
      uiOutput(ns("kpi_deals"))
    ),

    # Charts Row
    layout_columns(
      col_widths = c(8, 4),
      card(
        id = ns("revenue_chart"),
        card_header("Revenue Trend"),
        card_body(
          plotlyOutput(ns("revenue_trend_plot"), height = "300px")
        )
      ),
      card(
        id = ns("product_chart"),
        card_header("Sales by Product"),
        card_body(
          plotlyOutput(ns("product_donut_plot"), height = "300px")
        )
      )
    ),

    # Recent Transactions
    card(
      id = ns("recent_activity"),
      card_header("Recent Transactions"),
      card_body(
        DTOutput(ns("recent_transactions_table"))
      )
    )
  )
}

mod_overview_server <- function(id, filtered_data) {
  moduleServer(id, function(input, output, session) {
    ns <- session$ns

    # KPI: Total Revenue (ARR)
    output$kpi_revenue <- renderUI({
      data <- filtered_data()
      total_arr <- sum(data$arr)
      kpi_card(
        id = ns("kpi_revenue_card"),
        title = "Total Revenue (ARR)",
        value = format_currency(total_arr),
        subtitle = paste(nrow(data), "transactions"),
        icon = "currency-dollar"
      )
    })

    # KPI: Monthly Recurring Revenue
    output$kpi_mrr <- renderUI({
      data <- filtered_data()
      total_mrr <- sum(data$mrr)
      kpi_card(
        id = ns("kpi_mrr_card"),
        title = "Monthly Revenue (MRR)",
        value = format_currency(total_mrr),
        subtitle = "Monthly recurring",
        icon = "graph-up"
      )
    })

    # KPI: Unique Customers
    output$kpi_customers <- renderUI({
      data <- filtered_data()
      unique_customers <- n_distinct(data$customer_id)
      kpi_card(
        id = ns("kpi_customers_card"),
        title = "Active Customers",
        value = format(unique_customers, big.mark = ","),
        subtitle = "Unique accounts",
        icon = "people"
      )
    })

    # KPI: Average Deal Size
    output$kpi_deals <- renderUI({
      data <- filtered_data()
      avg_deal <- mean(data$arr)
      kpi_card(
        id = ns("kpi_deals_card"),
        title = "Avg Deal Size",
        value = format_currency(avg_deal),
        subtitle = "Per transaction",
        icon = "briefcase"
      )
    })

    # Revenue Trend Chart
    output$revenue_trend_plot <- renderPlotly({
      data <- filtered_data()
      monthly <- calculate_monthly_metrics(data)

      create_trend_chart(
        monthly,
        x = "month",
        y = "total_arr",
        color = chart_colors$primary
      ) |>
        layout(
          xaxis = list(title = ""),
          yaxis = list(title = "ARR ($)", tickformat = ",.0f")
        )
    })

    # Product Distribution Donut
    output$product_donut_plot <- renderPlotly({
      data <- filtered_data()
      by_product <- data |>
        group_by(product) |>
        summarise(total_arr = sum(arr), .groups = "drop")

      create_donut_chart(
        by_product,
        labels = "product",
        values = "total_arr"
      )
    })

    # Recent Transactions Table
    output$recent_transactions_table <- renderDT({
      data <- filtered_data() |>
        arrange(desc(date)) |>
        head(10) |>
        select(date, company_name, product, region, arr) |>
        mutate(arr = paste0("$", format(arr, big.mark = ",")))

      datatable(
        data,
        colnames = c("Date", "Company", "Product", "Region", "ARR"),
        options = list(
          pageLength = 5,
          dom = "t",
          ordering = FALSE
        ),
        rownames = FALSE,
        class = "compact stripe"
      )
    })
  })
}
