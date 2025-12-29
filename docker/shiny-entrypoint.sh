#!/bin/bash
set -e

# Create Rprofile to set sass cache to temp directory
cat > /tmp/.Rprofile << 'EOF'
options(sass.cache = FALSE)
options(bslib.async = FALSE)
EOF
export R_PROFILE_USER=/tmp/.Rprofile

# Configure nginx with the correct PORT (Render sets this)
PORT=${PORT:-10000}
envsubst '${PORT}' < /etc/nginx/conf.d/shiny.conf.template > /etc/nginx/conf.d/shiny.conf

# Remove default nginx site
rm -f /etc/nginx/sites-enabled/default

# Start nginx in background
nginx -g 'daemon off;' &

# Start Shiny on internal port 3838
exec R -e "shiny::runApp('/app', host='127.0.0.1', port=3838, launch.browser=FALSE)"
