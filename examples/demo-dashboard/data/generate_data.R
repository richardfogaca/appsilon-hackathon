# Generate sample sales and customer data for the demo dashboard
# Run this script to regenerate the sample data files

set.seed(42)

library(dplyr)
library(lubridate)

# Configuration
n_customers <- 200
n_transactions <- 1000
date_range <- seq(as.Date("2024-01-01"), as.Date("2024-12-31"), by = "day")

# Reference data
regions <- c("North America", "EMEA", "APAC", "LATAM")
products <- c("Enterprise", "Pro", "Starter")
segments <- c("Enterprise", "SMB", "Startup")
industries <- c("Technology", "Healthcare", "Finance", "Retail", "Manufacturing", "Education")

sales_reps <- c(
  "Alice Johnson", "Bob Smith", "Carol Davis", "David Wilson",
  "Emma Brown", "Frank Miller", "Grace Lee", "Henry Taylor",
  "Ivy Chen", "Jack Anderson", "Kate Martin", "Leo Garcia"
)

company_prefixes <- c(
  "Acme", "Global", "Prime", "NextGen", "Apex", "Zenith", "Atlas",
  "Quantum", "Vertex", "Fusion", "Synergy", "Pinnacle", "Horizon",
  "Catalyst", "Momentum", "Velocity", "Sterling", "Vanguard"
)

company_suffixes <- c(
  "Corp", "Inc", "Technologies", "Solutions", "Systems", "Group",
  "Industries", "Partners", "Dynamics", "Ventures", "Labs", "Works"
)

# Generate customer data
generate_customers <- function(n) {
  tibble(
    customer_id = sprintf("CUST-%04d", 1:n),
    company_name = paste(
      sample(company_prefixes, n, replace = TRUE),
      sample(company_suffixes, n, replace = TRUE)
    ),
    industry = sample(industries, n, replace = TRUE),
    employee_count = sample(c(
      sample(10:50, n * 0.3, replace = TRUE),      # Startups
      sample(51:500, n * 0.5, replace = TRUE),     # SMB
      sample(501:10000, n * 0.2, replace = TRUE)   # Enterprise
    ), n),
    region = sample(regions, n, replace = TRUE, prob = c(0.4, 0.3, 0.2, 0.1)),
    signup_date = sample(seq(as.Date("2020-01-01"), as.Date("2024-06-30"), by = "day"), n, replace = TRUE),
    health_score = pmin(100, pmax(0, round(rnorm(n, mean = 72, sd = 15))))
  ) |>
    mutate(
      segment = case_when(
        employee_count > 500 ~ "Enterprise",
        employee_count > 50 ~ "SMB",
        TRUE ~ "Startup"
      )
    )
}

# Generate sales transactions with realistic patterns
generate_sales <- function(n, customers) {
  # Base ARR by product
  arr_ranges <- list(
    Enterprise = c(50000, 500000),
    Pro = c(10000, 75000),
    Starter = c(1000, 15000)
  )

  transactions <- tibble(
    transaction_id = sprintf("TXN-%06d", 1:n),
    date = sample(date_range, n, replace = TRUE),
    customer_id = sample(customers$customer_id, n, replace = TRUE)
  ) |>
    left_join(
      customers |> select(customer_id, company_name, region, segment),
      by = "customer_id"
    ) |>
    mutate(
      # Product choice influenced by segment
      product = case_when(
        segment == "Enterprise" ~ sample(c("Enterprise", "Pro"), n(), replace = TRUE, prob = c(0.7, 0.3)),
        segment == "SMB" ~ sample(c("Enterprise", "Pro", "Starter"), n(), replace = TRUE, prob = c(0.1, 0.6, 0.3)),
        TRUE ~ sample(c("Pro", "Starter"), n(), replace = TRUE, prob = c(0.3, 0.7))
      ),
      # ARR based on product
      arr = mapply(function(prod) {
        range <- arr_ranges[[prod]]
        round(runif(1, range[1], range[2]), -2)
      }, product),
      mrr = round(arr / 12, 2),
      # Assign sales rep (weighted by region)
      sales_rep = sample(sales_reps, n(), replace = TRUE)
    ) |>
    # Add some seasonality - Q4 is stronger
    mutate(
      month = month(date),
      arr = case_when(
        month %in% c(10, 11, 12) ~ arr * runif(n(), 1.1, 1.3),  # Q4 boost
        month %in% c(1, 2) ~ arr * runif(n(), 0.8, 0.95),        # Q1 slower
        TRUE ~ arr
      ),
      arr = round(arr, -2),
      mrr = round(arr / 12, 2)
    ) |>
    select(-month) |>
    arrange(date)

  transactions
}

# Generate the data
cat("Generating customer data...\n")
customers_data <- generate_customers(n_customers)

cat("Generating sales transactions...\n")
sales_data <- generate_sales(n_transactions, customers_data)

# Save as RDS files
cat("Saving data files...\n")
saveRDS(customers_data, "sample_customers.rds")
saveRDS(sales_data, "sample_sales.rds")

# Print summary
cat("\n=== Data Generation Complete ===\n")
cat(sprintf("Customers: %d\n", nrow(customers_data)))
cat(sprintf("Transactions: %d\n", nrow(sales_data)))
cat(sprintf("Total ARR: $%s\n", format(sum(sales_data$arr), big.mark = ",")))
cat(sprintf("Date range: %s to %s\n", min(sales_data$date), max(sales_data$date)))
cat("\nBy Region:\n")
print(sales_data |> group_by(region) |> summarise(n = n(), total_arr = sum(arr)))
cat("\nBy Product:\n")
print(sales_data |> group_by(product) |> summarise(n = n(), total_arr = sum(arr)))
