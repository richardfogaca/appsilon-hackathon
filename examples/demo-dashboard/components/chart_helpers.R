# Chart Helper Functions
# Utility functions for creating consistent plotly charts

# Common plotly layout settings
plotly_layout_defaults <- function(p, title = NULL) {
  p |>
    layout(
      title = list(text = title, x = 0, font = list(size = 14)),
      margin = list(t = 40, b = 40, l = 50, r = 20),
      paper_bgcolor = "transparent",
      plot_bgcolor = "transparent",
      font = list(family = "system-ui, -apple-system, sans-serif"),
      hoverlabel = list(
        bgcolor = "white",
        font = list(size = 12)
      )
    ) |>
    config(displayModeBar = FALSE)
}

# Create a line chart for trends
create_trend_chart <- function(data, x, y, title = NULL, color = "#0d6efd") {
  plot_ly(
    data,
    x = as.formula(paste0("~", x)),
    y = as.formula(paste0("~", y)),
    type = "scatter",
    mode = "lines+markers",
    line = list(color = color, width = 2),
    marker = list(color = color, size = 6),
    hovertemplate = paste0(
      "<b>%{x|%b %Y}</b><br>",
      "$%{y:,.0f}<extra></extra>"
    )
  ) |>
    plotly_layout_defaults(title)
}

# Create a bar chart
create_bar_chart <- function(data, x, y, title = NULL, color = "#0d6efd", horizontal = FALSE) {
  if (horizontal) {
    plot_ly(
      data,
      y = as.formula(paste0("~", x)),
      x = as.formula(paste0("~", y)),
      type = "bar",
      orientation = "h",
      marker = list(color = color),
      hovertemplate = paste0(
        "<b>%{y}</b><br>",
        "$%{x:,.0f}<extra></extra>"
      )
    )
  } else {
    plot_ly(
      data,
      x = as.formula(paste0("~", x)),
      y = as.formula(paste0("~", y)),
      type = "bar",
      marker = list(color = color),
      hovertemplate = paste0(
        "<b>%{x}</b><br>",
        "$%{y:,.0f}<extra></extra>"
      )
    )
  } |>
    plotly_layout_defaults(title)
}

# Create a grouped bar chart
create_grouped_bar_chart <- function(data, x, y, group, title = NULL) {
  plot_ly(
    data,
    x = as.formula(paste0("~", x)),
    y = as.formula(paste0("~", y)),
    color = as.formula(paste0("~", group)),
    type = "bar",
    hovertemplate = paste0(
      "<b>%{x}</b><br>",
      "%{data.name}: $%{y:,.0f}<extra></extra>"
    )
  ) |>
    layout(barmode = "group") |>
    plotly_layout_defaults(title)
}

# Create a pie/donut chart
create_donut_chart <- function(data, labels, values, title = NULL) {
  plot_ly(
    data,
    labels = as.formula(paste0("~", labels)),
    values = as.formula(paste0("~", values)),
    type = "pie",
    hole = 0.5,
    textinfo = "label+percent",
    hovertemplate = paste0(
      "<b>%{label}</b><br>",
      "$%{value:,.0f}<br>",
      "%{percent}<extra></extra>"
    )
  ) |>
    plotly_layout_defaults(title) |>
    layout(showlegend = TRUE)
}

# Color palette for consistent theming
chart_colors <- list(
  primary = "#0d6efd",
  success = "#198754",
  warning = "#ffc107",
  danger = "#dc3545",
  info = "#0dcaf0",
  secondary = "#6c757d",
  palette = c("#0d6efd", "#198754", "#ffc107", "#dc3545", "#0dcaf0", "#6c757d", "#6610f2", "#fd7e14")
)
