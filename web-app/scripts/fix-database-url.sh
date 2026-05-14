#!/bin/bash
# Script to help fix DATABASE_URL to use connection pooling
# This script will show you what needs to be changed

echo "🔧 DATABASE_URL Fix Helper"
echo "=========================="
echo ""

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
  echo "❌ .env.local file not found"
  echo "   Please create it first or run this from the web-app directory"
  exit 1
fi

# Check current DATABASE_URL
CURRENT_URL=$(grep "^DATABASE_URL=" .env.local | cut -d'=' -f2- | tr -d '"')

if [ -z "$CURRENT_URL" ]; then
  echo "❌ DATABASE_URL not found in .env.local"
  exit 1
fi

echo "Current DATABASE_URL:"
echo "  $CURRENT_URL"
echo ""

# Check if already using pooling
if echo "$CURRENT_URL" | grep -q "pooler.supabase.com"; then
  echo "✅ Already using connection pooling!"
  echo "   Your DATABASE_URL is correctly configured."
  exit 0
fi

# Extract password from current URL
PASSWORD=$(echo "$CURRENT_URL" | sed -n 's/.*:\/\/postgres:\([^@]*\)@.*/\1/p')

if [ -z "$PASSWORD" ]; then
  echo "⚠️  Could not extract password from current URL"
  echo "   You'll need to manually update your DATABASE_URL"
else
  echo "📋 Steps to Fix:"
  echo ""
  echo "1. Go to: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database"
  echo "2. Scroll to 'Connection string' section"
  echo "3. Click 'Connection pooling' tab"
  echo "4. Select 'Session mode' (port 6543)"
  echo "5. Copy the connection string"
  echo "6. Replace [YOUR-PASSWORD] with: $PASSWORD"
  echo ""
  echo "The new URL should look like:"
  echo "  postgresql://postgres.ypkvixtdgvaxjwvjljkg:$PASSWORD@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
  echo ""
  echo "7. Update DATABASE_URL in .env.local with the new URL"
  echo ""
  echo "Or, if you know your region, you can use this command:"
  echo ""
  echo "  sed -i.bak 's|DATABASE_URL=.*|DATABASE_URL=\"postgresql://postgres.ypkvixtdgvaxjwvjljkg:$PASSWORD@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true\"|' .env.local"
  echo ""
  echo "  (Replace [REGION] with your actual region, e.g., us-east-1)"
fi

echo ""
echo "After updating, test with:"
echo "  node scripts/diagnose-500-errors.js"


