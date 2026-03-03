#!/bin/sh

# Docker entrypoint script for Angular frontend
# This script generates config.json from environment variables

set -e

echo "🔧 Generating runtime configuration..."

# Default values
API_URL="${API_URL:-http://localhost:7023/api}"
AUTH0_DOMAIN="${AUTH0_DOMAIN:-dev-df03w7lkrgppd8h0.us.auth0.com}"
AUTH0_CLIENT_ID="${AUTH0_CLIENT_ID:-Dzqo8DnIxgepKk1JzAZOhcWJ7RdOxsax}"
AUTH0_AUDIENCE="${AUTH0_AUDIENCE:-https://api.ismanila.org/veracism}"

# Generate config.json with environment variables
cat > /usr/share/nginx/html/assets/config.json <<EOF
{
  "apiUrl": "${API_URL}",
  "production": true,
  "auth0": {
    "domain": "${AUTH0_DOMAIN}",
    "clientId": "${AUTH0_CLIENT_ID}",
    "audience": "${AUTH0_AUDIENCE}"
  }
}
EOF

echo "✅ Configuration generated:"
cat /usr/share/nginx/html/assets/config.json

# Start nginx
echo "🚀 Starting Nginx..."
exec nginx -g 'daemon off;'
