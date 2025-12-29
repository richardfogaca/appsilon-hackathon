# Global configuration and data loading for Sales Analytics Dashboard

# Load required packages
library(shiny)
library(shinyjs)
library(bslib)
library(bsicons)
library(dplyr)
library(lubridate)
library(plotly)
library(DT)
library(jsonlite)
library(yaml)

# Load the shinyAIAssistant package from the local development path
# In production, this would be installed via install.packages() or devtools::install()
# For demo purposes, we set up the resource path manually and source the R files

# Register the widget assets path (normally done by package installation)
# Use environment variable for Docker, fallback to relative path for local dev
r_shiny_base <- Sys.getenv("R_SHINY_PACKAGE_PATH", normalizePath("../../packages/r-shiny"))
shiny::addResourcePath(
  "shiny-ai-assistant",
  file.path(r_shiny_base, "inst/www")
)

# Define a modified aiAssistantWidget that doesn't call addResourcePath again
aiAssistantWidget <- function(
    apiUrl,
    position = "bottom-right",
    theme = "auto",
    manifest = NULL,
    dataSources = NULL,
    enableDataQueries = FALSE
) {
  stopifnot(
    is.character(apiUrl) && length(apiUrl) == 1,
    position %in% c("bottom-right", "bottom-left"),
    theme %in% c("light", "dark", "auto")
  )

  config <- list(
    apiUrl = apiUrl,
    position = position,
    theme = theme
  )

  # Add manifest if provided - load and parse YAML file
  if (!is.null(manifest)) {
    if (is.character(manifest) && length(manifest) == 1) {
      if (file.exists(manifest)) {
        config$manifest <- yaml::read_yaml(manifest)
        config$enableActions <- TRUE
      } else {
        warning(sprintf("Manifest file not found: %s", manifest))
      }
    } else if (is.list(manifest)) {
      config$manifest <- manifest
      config$enableActions <- TRUE
    }
  }

  # Add Level 3 data query support if enabled
  if (enableDataQueries && !is.null(dataSources)) {
    config$enableDataQueries <- TRUE
    config$dataSchema <- list(sources = dataSources)
  }

  shiny::tagList(
    shiny::tags$link(
      rel = "stylesheet",
      href = "shiny-ai-assistant/shiny-ai-assistant.css"
    ),
    shiny::tags$script(
      src = "shiny-ai-assistant/shiny-ai-assistant.js"
    ),
    shiny::tags$script(
      shiny::HTML(sprintf(
        "document.addEventListener('DOMContentLoaded', function() { if (window.ShinyAIAssistant) { window.ShinyAIAssistant.init(%s); } });",
        jsonlite::toJSON(config, auto_unbox = TRUE)
      ))
    )
  )
}

# Source the handler and query utility functions
source(file.path(r_shiny_base, "R/handlers.R"))
source(file.path(r_shiny_base, "R/query_utils.R"))

# Load sample data
sales_data <- readRDS("data/sample_sales.rds")
customers_data <- readRDS("data/sample_customers.rds")

# Reference data for filters
REGIONS <- c("All", sort(unique(sales_data$region)))
PRODUCTS <- c("All", sort(unique(sales_data$product)))
SEGMENTS <- c("All", sort(unique(sales_data$segment)))

# Date range from data
DATE_MIN <- min(sales_data$date)
DATE_MAX <- max(sales_data$date)

# Utility function to filter data based on current filters
filter_sales_data <- function(data, date_range, region, product, segment) {
  filtered <- data |>
    filter(date >= date_range[1], date <= date_range[2])

  if (region != "All") {
    filtered <- filtered |> filter(region == !!region)
  }
  if (product != "All") {
    filtered <- filtered |> filter(product == !!product)
  }
  if (segment != "All") {
    filtered <- filtered |> filter(segment == !!segment)
  }

  filtered
}

# Calculate monthly aggregates for trend charts
calculate_monthly_metrics <- function(data) {
  data |>
    mutate(month = floor_date(date, "month")) |>
    group_by(month) |>
    summarise(
      transactions = n(),
      total_arr = sum(arr),
      total_mrr = sum(mrr),
      avg_deal_size = mean(arr),
      .groups = "drop"
    ) |>
    arrange(month)
}

# Format currency values
format_currency <- function(x, prefix = "$", suffix = "") {
  if (abs(x) >= 1e6) {
    paste0(prefix, round(x / 1e6, 1), "M", suffix)
  } else if (abs(x) >= 1e3) {
    paste0(prefix, round(x / 1e3, 1), "K", suffix)
  } else {
    paste0(prefix, round(x, 0), suffix)
  }
}

# Vectorized version
format_currency_vec <- Vectorize(format_currency)

# Source modules
source("modules/mod_overview.R")
source("modules/mod_regional.R")
source("modules/mod_details.R")
source("modules/mod_data_explorer.R")

# Source components
source("components/kpi_card.R")
source("components/chart_helpers.R")
