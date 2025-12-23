#' Setup AI Assistant Action Handlers
#'
#' Register server-side handlers for AI-requested actions. This enables
#' Level 2 capability where the AI can execute custom actions in your
#' Shiny application, such as updating filters, creating charts, or
#' modifying dashboard state.
#'
#' @param session Shiny session object. Usually passed from the server function.
#' @param handlers Named list of handler functions. Each handler receives
#'   a `params` list containing the action parameters from the AI.
#'
#' @return Invisibly returns NULL. Called for side effects.
#'
#' @export
#'
#' @examples
#' if (interactive()) {
#'   library(shiny)
#'   library(shinyAIAssistant)
#'
#'   ui <- fluidPage(
#'     selectInput("region", "Region", choices = c("All", "North", "South", "East", "West")),
#'     plotOutput("salesPlot"),
#'     aiAssistantWidget(apiUrl = "https://your-api.com/chat")
#'   )
#'
#'   server <- function(input, output, session) {
#'     output$salesPlot <- renderPlot({
#'       # Your plot code here
#'       plot(1:10)
#'     })
#'
#'     # Register action handlers for the AI
#'     aiAssistantHandler(session, handlers = list(
#'       # Handle filter changes
#'       set_filter = function(params) {
#'         shiny::updateSelectInput(
#'           session,
#'           params$filterId,
#'           selected = params$value
#'         )
#'         list(success = TRUE, message = "Filter updated")
#'       },
#'
#'       # Handle date range changes
#'       set_date_range = function(params) {
#'         shiny::updateDateRangeInput(
#'           session,
#'           params$inputId,
#'           start = params$start,
#'           end = params$end
#'         )
#'         list(success = TRUE)
#'       }
#'     ))
#'   }
#'
#'   shinyApp(ui, server)
#' }
aiAssistantHandler <- function(session, handlers = list()) {
  # Validate inputs
  stopifnot(
    inherits(session, "ShinySession") || inherits(session, "session_proxy"),
    is.list(handlers)
  )

  # Listen for AI action requests
  shiny::observeEvent(session$input[["__ai_assistant_action__"]], {
    action <- session$input[["__ai_assistant_action__"]]

    # Find the appropriate handler
    handler <- handlers[[action$type]]

    # Execute handler or return error
    result <- if (!is.null(handler)) {
      tryCatch(
        {
          handler_result <- handler(action$params)
          # Ensure result is a list
          if (!is.list(handler_result)) {
            handler_result <- list(success = TRUE, result = handler_result)
          }
          # Ensure success field exists
          if (is.null(handler_result$success)) {
            handler_result$success <- TRUE
          }
          handler_result
        },
        error = function(e) {
          list(success = FALSE, error = e$message)
        }
      )
    } else {
      list(
        success = FALSE,
        error = paste("Unknown action type:", action$type)
      )
    }

    # Include request ID for correlation
    result$requestId <- action$requestId

    # Send result back to JavaScript
    session$sendCustomMessage("__ai_assistant_result__", result)
  }, ignoreInit = TRUE)

  invisible(NULL)
}
