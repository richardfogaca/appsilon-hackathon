#' Apply Query Filters to a Data Frame
#'
#' Applies a list of filter conditions to a data frame based on field, operator, and value.
#' Supported operators: eq, neq, gt, lt, gte, lte, in, nin, contains, between.
#'
#' @param data Data frame to filter.
#' @param filters List of filter objects, each with: field, operator, value.
#'
#' @return Filtered data frame.
#'
#' @keywords internal
apply_query_filters <- function(data, filters) {
  if (is.null(filters) || length(filters) == 0) {
    return(data)
  }

  for (f in filters) {
    field <- f$field
    op <- f$operator
    val <- f$value

    if (!field %in% names(data)) {
      next
    }

    data <- switch(op,
      "eq" = data[data[[field]] == val, , drop = FALSE],
      "neq" = data[data[[field]] != val, , drop = FALSE],
      "gt" = data[data[[field]] > val, , drop = FALSE],
      "lt" = data[data[[field]] < val, , drop = FALSE],
      "gte" = data[data[[field]] >= val, , drop = FALSE],
      "lte" = data[data[[field]] <= val, , drop = FALSE],
      "in" = data[data[[field]] %in% val, , drop = FALSE],
      "nin" = data[!data[[field]] %in% val, , drop = FALSE],
      "contains" = data[grepl(val, data[[field]], ignore.case = TRUE), , drop = FALSE],
      "between" = {
        if (length(val) >= 2) {
          data[data[[field]] >= val[[1]] & data[[field]] <= val[[2]], , drop = FALSE]
        } else {
          data
        }
      },
      data
    )
  }

  data
}

#' Apply Ordering to a Data Frame
#'
#' Orders a data frame by one or more fields with specified directions.
#'
#' @param data Data frame to order.
#' @param order_by List of order specifications, each with: field, direction ("asc" or "desc").
#'
#' @return Ordered data frame.
#'
#' @keywords internal
apply_query_ordering <- function(data, order_by) {
  if (is.null(order_by) || length(order_by) == 0) {
    return(data)
  }

  # Build order arguments
  order_args <- list()
  for (o in order_by) {
    if (o$field %in% names(data)) {
      col <- data[[o$field]]
      if (identical(o$direction, "desc")) {
        order_args <- c(order_args, list(-xtfrm(col)))
      } else {
        order_args <- c(order_args, list(col))
      }
    }
  }

  if (length(order_args) > 0) {
    data <- data[do.call(order, order_args), , drop = FALSE]
  }

  data
}

#' Apply Aggregations with Grouping
#'
#' Aggregates a data frame by specified group fields and aggregation functions.
#'
#' @param data Data frame to aggregate.
#' @param group_by Character vector of field names to group by.
#' @param aggregations List of aggregation specs, each with: field, function, alias (optional).
#'   Supported functions: sum, avg, min, max, count, distinct.
#' @param select Character vector of fields to select (used when no aggregations).
#'
#' @return Aggregated data frame.
#'
#' @keywords internal
apply_query_aggregations <- function(data, group_by, aggregations, select = NULL) {
  # Convert list parameters to character vectors (JSON arrays become lists)
  if (is.list(select)) select <- unlist(select)
  if (is.list(group_by)) group_by <- unlist(group_by)

  if (is.null(aggregations) || length(aggregations) == 0) {
    # No aggregations, just select fields
    if (!is.null(select) && length(select) > 0) {
      valid_cols <- intersect(select, names(data))
      if (length(valid_cols) > 0) {
        return(data[, valid_cols, drop = FALSE])
      }
    }
    return(data)
  }

  # With aggregations, perform grouping
  if (is.null(group_by) || length(group_by) == 0) {
    # No grouping - aggregate entire dataset
    result <- data.frame(row.names = 1)
    for (agg in aggregations) {
      col_name <- if (!is.null(agg$alias)) agg$alias else paste0(agg$`function`, "_", agg$field)
      col_data <- data[[agg$field]]

      result[[col_name]] <- switch(agg$`function`,
        "sum" = sum(col_data, na.rm = TRUE),
        "avg" = mean(col_data, na.rm = TRUE),
        "min" = min(col_data, na.rm = TRUE),
        "max" = max(col_data, na.rm = TRUE),
        "count" = length(col_data),
        "distinct" = length(unique(col_data)),
        NA
      )
    }
    return(result)
  }

  # With grouping
  valid_groups <- intersect(group_by, names(data))
  if (length(valid_groups) == 0) {
    return(data)
  }

  # Use aggregate for each aggregation
  results <- list()

  for (agg in aggregations) {
    col_name <- if (!is.null(agg$alias)) agg$alias else paste0(agg$`function`, "_", agg$field)

    agg_fn <- switch(agg$`function`,
      "sum" = function(x) sum(x, na.rm = TRUE),
      "avg" = function(x) mean(x, na.rm = TRUE),
      "min" = function(x) min(x, na.rm = TRUE),
      "max" = function(x) max(x, na.rm = TRUE),
      "count" = length,
      "distinct" = function(x) length(unique(x)),
      function(x) NA
    )

    formula_str <- paste(agg$field, "~", paste(valid_groups, collapse = " + "))
    agg_result <- stats::aggregate(
      stats::formula(formula_str),
      data = data,
      FUN = agg_fn
    )
    names(agg_result)[ncol(agg_result)] <- col_name
    results[[col_name]] <- agg_result
  }

  # Merge all aggregation results
  if (length(results) == 1) {
    return(results[[1]])
  }

  merged <- results[[1]]
  for (i in 2:length(results)) {
    merged <- merge(merged, results[[i]], by = valid_groups)
  }

  merged
}

#' Execute a Data Query
#'
#' Main function to execute a data query against a data frame.
#' Applies filters, aggregations, ordering, and pagination.
#'
#' @param data Data frame to query.
#' @param query Query object with: select, filters, groupBy, aggregations, orderBy, limit, offset.
#'
#' @return List with: success, data (JSON string), totalCount, error (if failed).
#'
#' @keywords internal
execute_data_query <- function(data, query) {
  tryCatch({
    message("[execute_data_query] Starting...")
    message("[execute_data_query] query$select type: ", class(query$select))
    message("[execute_data_query] query$select: ", paste(query$select, collapse=", "))
    message("[execute_data_query] query$orderBy type: ", class(query$orderBy))
    message("[execute_data_query] query$aggregations type: ", class(query$aggregations))

    original_count <- nrow(data)
    message("[execute_data_query] original_count: ", original_count)

    # Apply filters
    if (!is.null(query$filters)) {
      message("[execute_data_query] Applying filters...")
      data <- apply_query_filters(data, query$filters)
    }

    filtered_count <- nrow(data)
    message("[execute_data_query] filtered_count: ", filtered_count)

    # Apply aggregations (and select)
    message("[execute_data_query] Calling apply_query_aggregations...")
    data <- apply_query_aggregations(
      data,
      query$groupBy,
      query$aggregations,
      query$select
    )
    message("[execute_data_query] After aggregations, rows: ", nrow(data))

    # Apply ordering
    if (!is.null(query$orderBy)) {
      data <- apply_query_ordering(data, query$orderBy)
    }

    # Apply pagination
    if (!is.null(query$offset) && query$offset > 0) {
      if (query$offset < nrow(data)) {
        data <- data[(query$offset + 1):nrow(data), , drop = FALSE]
      } else {
        data <- data[0, , drop = FALSE]
      }
    }

    if (!is.null(query$limit) && query$limit > 0) {
      data <- utils::head(data, query$limit)
    }

    list(
      success = TRUE,
      data = jsonlite::toJSON(data, auto_unbox = TRUE, dataframe = "rows"),
      totalCount = filtered_count
    )
  }, error = function(e) {
    list(
      success = FALSE,
      error = e$message,
      data = "[]",
      totalCount = 0
    )
  })
}
