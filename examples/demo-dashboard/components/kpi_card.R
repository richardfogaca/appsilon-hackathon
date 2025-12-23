# KPI Card Component
# Creates a styled card with a metric value and optional trend indicator

#' Create a KPI card
#' @param id Unique identifier for the card
#' @param title Title of the KPI
#' @param value Current value (formatted string)
#' @param subtitle Optional subtitle or context
#' @param trend Optional trend value (positive/negative number)
#' @param icon Optional icon class (uses bsicons)
kpi_card <- function(id, title, value, subtitle = NULL, trend = NULL, icon = NULL) {
  trend_html <- if (!is.null(trend)) {
    trend_class <- if (trend >= 0) "text-success" else "text-danger"
    trend_icon <- if (trend >= 0) "arrow-up" else "arrow-down"
    trend_text <- paste0(if (trend >= 0) "+" else "", round(trend, 1), "%")
    tags$span(
      class = paste("kpi-trend", trend_class),
      bsicons::bs_icon(trend_icon),
      trend_text
    )
  }

  icon_html <- if (!is.null(icon)) {
    tags$div(
      class = "kpi-icon",
      bsicons::bs_icon(icon)
    )
  }

  card(
    id = id,
    class = "kpi-card",
    card_body(
      class = "d-flex align-items-center",
      icon_html,
      tags$div(
        class = "kpi-content flex-grow-1",
        tags$div(class = "kpi-title text-muted", title),
        tags$div(class = "kpi-value", value),
        if (!is.null(subtitle)) tags$div(class = "kpi-subtitle text-muted small", subtitle),
        trend_html
      )
    )
  )
}

#' Create a dynamic KPI card output
#' @param id Output ID for the card
kpi_card_output <- function(id) {
  uiOutput(id)
}

#' Render a KPI card on the server side
#' @param id Output ID
#' @param title Title of the KPI
#' @param value_expr Expression that returns the current value
#' @param subtitle_expr Optional expression for subtitle
#' @param trend_expr Optional expression for trend
#' @param icon Icon name
render_kpi_card <- function(output, id, title, value_expr, subtitle_expr = NULL, trend_expr = NULL, icon = NULL) {
  output[[id]] <- renderUI({
    value <- value_expr()
    subtitle <- if (!is.null(subtitle_expr)) subtitle_expr() else NULL
    trend <- if (!is.null(trend_expr)) trend_expr() else NULL
    kpi_card(id = paste0(id, "-card"), title = title, value = value, subtitle = subtitle, trend = trend, icon = icon)
  })
}
