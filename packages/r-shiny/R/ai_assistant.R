#' AI Assistant Widget for Shiny
#'
#' Add an AI-powered chat assistant to your Shiny dashboard. The widget
#' provides a floating chat interface that can discover UI components,
#' navigate between tabs, highlight elements, and execute custom actions.
#'
#' @param apiUrl Character. URL of the chat API endpoint (required).
#' @param position Character. Widget position: "bottom-right" or "bottom-left".
#'   Default is "bottom-right".
#' @param theme Character. Widget theme: "light", "dark", or "auto".
#'   Default is "auto" which follows system preference.
#' @param manifest Character. Path to dashboard manifest YAML file (optional).
#'   Provides additional metadata about the dashboard for enhanced AI understanding.
#' @param dataSources List. Define data sources available for AI queries (Level 3).
#'   Each source should have: id, name, description, and fields (list of field definitions).
#'   See examples for structure.
#' @param enableDataQueries Logical. Enable Level 3 data query capability.
#'   Requires dataSources to be defined. Default is FALSE.
#'
#' @return Shiny UI tags to include in your UI definition.
#'
#' @export
#'
#' @examples
#' if (interactive()) {
#'   library(shiny)
#'   library(shinyAIAssistant)
#'
#'   ui <- fluidPage(
#'     titlePanel("My Dashboard"),
#'     sidebarLayout(
#'       sidebarPanel(
#'         selectInput("region", "Region", choices = c("North", "South", "East", "West"))
#'       ),
#'       mainPanel(
#'         plotOutput("myPlot")
#'       )
#'     ),
#'     # Add the AI assistant widget
#'     aiAssistantWidget(apiUrl = "https://your-api.com/chat")
#'   )
#'
#'   server <- function(input, output, session) {
#'     output$myPlot <- renderPlot({
#'       plot(1:10, main = paste("Region:", input$region))
#'     })
#'   }
#'
#'   shinyApp(ui, server)
#' }
aiAssistantWidget <- function(
    apiUrl,
    position = "bottom-right",
    theme = "auto",
    manifest = NULL,
    dataSources = NULL,
    enableDataQueries = FALSE
) {
  # Validate inputs
  stopifnot(
    is.character(apiUrl) && length(apiUrl) == 1,
    position %in% c("bottom-right", "bottom-left"),
    theme %in% c("light", "dark", "auto")
  )

  # Register resource path for serving JS/CSS

shiny::addResourcePath(
    "shiny-ai-assistant",
    system.file("www", package = "shinyAIAssistant")
  )

  # Build configuration object
  config <- list(
    apiUrl = apiUrl,
    position = position,
    theme = theme
  )

  # Add manifest if provided
  if (!is.null(manifest)) {
    # If manifest is a file path string, load and parse the YAML
    if (is.character(manifest) && length(manifest) == 1) {
      if (file.exists(manifest)) {
        config$manifest <- yaml::read_yaml(manifest)
        config$enableActions <- TRUE
      } else {
        warning(sprintf("Manifest file not found: %s", manifest))
      }
    } else if (is.list(manifest)) {
      # If manifest is already a parsed list, use it directly
      config$manifest <- manifest
      config$enableActions <- TRUE
    }
  }

  # Add Level 3 data query support if enabled
  if (enableDataQueries && !is.null(dataSources)) {
    config$enableDataQueries <- TRUE
    config$dataSchema <- list(sources = dataSources)
  }

  # Return widget tags
  shiny::tagList(
    # Load widget CSS
    shiny::tags$link(
      rel = "stylesheet",
      href = "shiny-ai-assistant/shiny-ai-assistant.css"
    ),
    # Load widget JavaScript bundle
    shiny::tags$script(
      src = "shiny-ai-assistant/shiny-ai-assistant.js"
    ),
    # Initialize widget with configuration
    shiny::tags$script(
      shiny::HTML(sprintf(
        "document.addEventListener('DOMContentLoaded', function() { if (window.ShinyAIAssistant) { window.ShinyAIAssistant.init(%s); } });",
        jsonlite::toJSON(config, auto_unbox = TRUE)
      ))
    )
  )
}
