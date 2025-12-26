#!/bin/bash
set -e

# Create Rprofile to set sass cache to temp directory
# This avoids warnings about read-only /app directory
cat > /tmp/.Rprofile << 'EOF'
# Set sass cache to temp directory (app dir is read-only)
options(sass.cache = FALSE)
options(bslib.async = FALSE)
EOF

# Make R use our Rprofile
export R_PROFILE_USER=/tmp/.Rprofile

exec "$@"
