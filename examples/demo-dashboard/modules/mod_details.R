# Transaction Details Module
# Displays detailed transaction data with filtering and search

mod_details_ui <- function(id) {
  ns <- NS(id)

  tagList(
    # Summary Stats Row
    layout_columns(
      col_widths = c(4, 4, 4),
      uiOutput(ns("detail_total")),
      uiOutput(ns("detail_avg")),
      uiOutput(ns("detail_count"))
    ),

    # Main Transaction Table
    card(
      id = ns("transactions_table"),
      card_header(
        class = "d-flex justify-content-between align-items-center",
        "All Transactions",
        downloadButton(ns("download_data"), "Export CSV", class = "btn-sm")
      ),
      card_body(
        DTOutput(ns("full_transactions_table"))
      )
    ),

    # Customer Details (shows when row selected)
    layout_columns(
      col_widths = c(6, 6),
      card(
        id = ns("customer_detail_card"),
        card_header("Customer Details"),
        card_body(
          uiOutput(ns("customer_details"))
        )
      ),
      card(
        id = ns("deal_pipeline"),
        card_header("Deal Distribution"),
        card_body(
          plotlyOutput(ns("deal_funnel"), height = "250px")
        )
      )
    )
  )
}

mod_details_server <- function(id, filtered_data) {
  moduleServer(id, function(input, output, session) {
    ns <- session$ns

    # Summary KPIs
    output$detail_total <- renderUI({
      data <- filtered_data()
      kpi_card(
        id = ns("detail_total_card"),
        title = "Total Value",
        value = format_currency(sum(data$arr)),
        subtitle = "All transactions",
        icon = "cash-stack"
      )
    })

    output$detail_avg <- renderUI({
      data <- filtered_data()
      kpi_card(
        id = ns("detail_avg_card"),
        title = "Average Deal",
        value = format_currency(mean(data$arr)),
        subtitle = "Per transaction",
        icon = "calculator"
      )
    })

    output$detail_count <- renderUI({
      data <- filtered_data()
      kpi_card(
        id = ns("detail_count_card"),
        title = "Transactions",
        value = format(nrow(data), big.mark = ","),
        subtitle = "In selected period",
        icon = "receipt"
      )
    })

    # Full Transactions Table
    output$full_transactions_table <- renderDT({
      data <- filtered_data() |>
        select(
          transaction_id, date, company_name, product,
          region, segment, arr, mrr, sales_rep
        ) |>
        mutate(
          arr = round(arr),
          mrr = round(mrr, 2)
        ) |>
        arrange(desc(date))

      datatable(
        data,
        colnames = c("ID", "Date", "Company", "Product", "Region", "Segment", "ARR", "MRR", "Sales Rep"),
        options = list(
          pageLength = 15,
          scrollX = TRUE,
          dom = "lfrtip",
          columnDefs = list(
            list(className = "dt-right", targets = c(6, 7))
          )
        ),
        rownames = FALSE,
        class = "compact stripe hover",
        filter = "top",
        selection = "single"
      ) |>
        formatCurrency(columns = c("arr", "mrr"), currency = "$", digits = 0)
    })

    # Selected row details
    selected_customer <- reactive({
      req(input$full_transactions_table_rows_selected)
      data <- filtered_data()
      row_idx <- input$full_transactions_table_rows_selected
      data[row_idx, ]
    })

    output$customer_details <- renderUI({
      if (is.null(input$full_transactions_table_rows_selected)) {
        return(tags$p(class = "text-muted", "Select a transaction to view customer details"))
      }

      txn <- selected_customer()
      customer <- customers_data |> filter(customer_id == txn$customer_id)

      if (nrow(customer) == 0) {
        return(tags$p(class = "text-muted", "Customer details not found"))
      }

      customer <- customer[1, ]

      tags$div(
        tags$h5(customer$company_name),
        tags$hr(),
        tags$dl(
          class = "row",
          tags$dt(class = "col-sm-4", "Industry"),
          tags$dd(class = "col-sm-8", customer$industry),
          tags$dt(class = "col-sm-4", "Employees"),
          tags$dd(class = "col-sm-8", format(customer$employee_count, big.mark = ",")),
          tags$dt(class = "col-sm-4", "Region"),
          tags$dd(class = "col-sm-8", customer$region),
          tags$dt(class = "col-sm-4", "Segment"),
          tags$dd(class = "col-sm-8", customer$segment),
          tags$dt(class = "col-sm-4", "Customer Since"),
          tags$dd(class = "col-sm-8", format(customer$signup_date, "%B %Y")),
          tags$dt(class = "col-sm-4", "Health Score"),
          tags$dd(class = "col-sm-8",
            tags$span(
              class = paste0("badge bg-", if (customer$health_score >= 70) "success" else if (customer$health_score >= 40) "warning" else "danger"),
              customer$health_score
            )
          )
        )
      )
    })

    # Deal Distribution Funnel
    output$deal_funnel <- renderPlotly({
      data <- filtered_data() |>
        mutate(
          deal_size = case_when(
            arr >= 100000 ~ "Enterprise ($100K+)",
            arr >= 50000 ~ "Mid-Market ($50K-$100K)",
            arr >= 10000 ~ "SMB ($10K-$50K)",
            TRUE ~ "Starter (<$10K)"
          )
        ) |>
        group_by(deal_size) |>
        summarise(count = n(), .groups = "drop") |>
        mutate(deal_size = factor(deal_size, levels = c(
          "Enterprise ($100K+)",
          "Mid-Market ($50K-$100K)",
          "SMB ($10K-$50K)",
          "Starter (<$10K)"
        ))) |>
        arrange(deal_size)

      plot_ly(
        data,
        x = ~count,
        y = ~deal_size,
        type = "bar",
        orientation = "h",
        marker = list(color = chart_colors$palette[1:4]),
        hovertemplate = "<b>%{y}</b><br>%{x} deals<extra></extra>"
      ) |>
        plotly_layout_defaults() |>
        layout(
          xaxis = list(title = "Number of Deals"),
          yaxis = list(title = "", autorange = "reversed")
        )
    })

    # Download handler
    output$download_data <- downloadHandler(
      filename = function() {
        paste0("transactions_", Sys.Date(), ".csv")
      },
      content = function(file) {
        data <- filtered_data() |>
          select(transaction_id, date, company_name, product, region, segment, arr, mrr, sales_rep)
        write.csv(data, file, row.names = FALSE)
      }
    )
  })
}
