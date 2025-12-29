#!/bin/bash
set -e

echo "Starting Shiny AI Dashboard..."

# Create Rprofile to set sass cache to temp directory
cat > /tmp/.Rprofile << 'EOF'
options(sass.cache = FALSE)
options(bslib.async = FALSE)
EOF
export R_PROFILE_USER=/tmp/.Rprofile

# Configure nginx with the correct PORT (Render sets this)
PORT=${PORT:-10000}
echo "Configuring nginx on port $PORT..."
envsubst '${PORT}' < /etc/nginx/conf.d/shiny.conf.template > /etc/nginx/conf.d/shiny.conf

# Remove default nginx site
rm -f /etc/nginx/sites-enabled/default

# Test nginx config
echo "Testing nginx configuration..."
nginx -t

# Start nginx in background
echo "Starting nginx..."
nginx &

# Give nginx a moment to start
sleep 1

# Start Shiny on internal port 3838
echo "Starting Shiny app on port 3838..."
echo "R_SHINY_PACKAGE_PATH=$R_SHINY_PACKAGE_PATH"
echo "SHINY_AI_API_URL=$SHINY_AI_API_URL"
exec R -e "shiny::runApp('/app', host='127.0.0.1', port=3838, launch.browser=FALSE)"
