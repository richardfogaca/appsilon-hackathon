# Regional Analysis Module
# Displays regional breakdown of sales performance

mod_regional_ui <- function(id) {
  ns <- NS(id)

  tagList(
    # Regional Summary Cards
    layout_columns(
      col_widths = c(3, 3, 3, 3),
      uiOutput(ns("region_na")),
      uiOutput(ns("region_emea")),
      uiOutput(ns("region_apac")),
      uiOutput(ns("region_latam"))
    ),

    # Charts Row
    layout_columns(
      col_widths = c(6, 6),
      card(
        id = ns("regional_bar_chart"),
        card_header("Revenue by Region"),
        card_body(
          plotlyOutput(ns("regional_bar_plot"), height = "350px")
        )
      ),
      card(
        id = ns("regional_product_chart"),
        card_header("Regional Product Mix"),
        card_body(
          plotlyOutput(ns("regional_product_plot"), height = "350px")
        )
      )
    ),

    # Top Sales Reps
    card(
      id = ns("top_performers"),
      card_header("Top Sales Representatives"),
      card_body(
        DTOutput(ns("top_reps_table"))
      )
    )
  )
}

mod_regional_server <- function(id, filtered_data) {
  moduleServer(id, function(input, output, session) {
    ns <- session$ns

    # Regional summary reactive
    regional_summary <- reactive({
      filtered_data() |>
        group_by(region) |>
        summarise(
          total_arr = sum(arr),
          transactions = n(),
          avg_deal = mean(arr),
          .groups = "drop"
        )
    })

    # Region KPI Cards
    render_region_kpi <- function(output_id, region_name) {
      output[[output_id]] <- renderUI({
        summary <- regional_summary()
        region_data <- summary |> filter(region == region_name)

        if (nrow(region_data) == 0) {
          value <- "$0"
          subtitle <- "No data"
        } else {
          value <- format_currency(region_data$total_arr)
          subtitle <- paste(region_data$transactions, "deals")
        }

        kpi_card(
          id = ns(paste0(output_id, "_card")),
          title = region_name,
          value = value,
          subtitle = subtitle,
          icon = "geo-alt"
        )
      })
    }

    render_region_kpi("region_na", "North America")
    render_region_kpi("region_emea", "EMEA")
    render_region_kpi("region_apac", "APAC")
    render_region_kpi("region_latam", "LATAM")

    # Regional Bar Chart
    output$regional_bar_plot <- renderPlotly({
      summary <- regional_summary() |>
        arrange(desc(total_arr))

      plot_ly(
        summary,
        x = ~reorder(region, -total_arr),
        y = ~total_arr,
        type = "bar",
        marker = list(
          color = chart_colors$palette[1:nrow(summary)]
        ),
        hovertemplate = "<b>%{x}</b><br>$%{y:,.0f}<extra></extra>"
      ) |>
        plotly_layout_defaults() |>
        layout(
          xaxis = list(title = ""),
          yaxis = list(title = "Total ARR ($)", tickformat = ",.0f")
        )
    })

    # Regional Product Mix (Grouped Bar)
    output$regional_product_plot <- renderPlotly({
      data <- filtered_data() |>
        group_by(region, product) |>
        summarise(total_arr = sum(arr), .groups = "drop")

      plot_ly(
        data,
        x = ~region,
        y = ~total_arr,
        color = ~product,
        type = "bar",
        colors = chart_colors$palette[1:3],
        hovertemplate = "<b>%{x}</b><br>%{data.name}: $%{y:,.0f}<extra></extra>"
      ) |>
        layout(barmode = "stack") |>
        plotly_layout_defaults() |>
        layout(
          xaxis = list(title = ""),
          yaxis = list(title = "ARR ($)", tickformat = ",.0f"),
          legend = list(orientation = "h", y = -0.15)
        )
    })

    # Top Sales Reps Table
    output$top_reps_table <- renderDT({
      data <- filtered_data() |>
        group_by(sales_rep, region) |>
        summarise(
          deals = n(),
          total_arr = sum(arr),
          avg_deal = mean(arr),
          .groups = "drop"
        ) |>
        arrange(desc(total_arr)) |>
        head(10) |>
        mutate(
          total_arr = paste0("$", format(round(total_arr), big.mark = ",")),
          avg_deal = paste0("$", format(round(avg_deal), big.mark = ","))
        )

      datatable(
        data,
        colnames = c("Sales Rep", "Region", "Deals", "Total ARR", "Avg Deal"),
        options = list(
          pageLength = 10,
          dom = "t",
          ordering = FALSE
        ),
        rownames = FALSE,
        class = "compact stripe"
      )
    })
  })
}
