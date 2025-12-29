FROM --platform=linux/amd64 rocker/shiny:4.3.2

RUN apt-get update && apt-get install -y --no-install-recommends \
    libcurl4-openssl-dev \
    libssl-dev \
    libxml2-dev \
    libfontconfig1-dev \
    libfreetype6-dev \
    libpng-dev \
    libtiff5-dev \
    libjpeg-dev \
    libharfbuzz-dev \
    libfribidi-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

RUN R -e "install.packages(c( \
    'shiny', \
    'shinyjs', \
    'bslib', \
    'bsicons', \
    'dplyr', \
    'lubridate', \
    'plotly', \
    'DT', \
    'jsonlite', \
    'yaml', \
    'devtools' \
), repos='https://cloud.r-project.org/', Ncpus=4)"

RUN mkdir -p /app /packages/r-shiny

WORKDIR /app

# Copy source files (instead of volume mounts for production)
COPY examples/demo-dashboard/ /app/
COPY packages/r-shiny/ /packages/r-shiny/

COPY docker/shiny-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Render sets PORT env var (default 10000), expose it
ENV PORT=10000
EXPOSE $PORT

ENTRYPOINT ["/entrypoint.sh"]
# Read PORT from environment variable (Render sets this)
CMD ["R", "-e", "shiny::runApp('/app', host='0.0.0.0', port=as.integer(Sys.getenv('PORT', '10000')), launch.browser=FALSE)"]
