#!/bin/bash

# Fix Next.js 404 errors by clearing cache and restarting dev server

echo "🔧 Fixing Next.js 404 errors..."

cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"

# Check if dev server is running
if pgrep -f "next dev" > /dev/null; then
    echo "⚠️  Dev server is running. Please stop it first (Ctrl+C in the terminal where it's running)"
    echo "   Then run this script again, or manually run:"
    echo "   cd \"$(pwd)\""
    echo "   rm -rf .next"
    echo "   npm run dev"
    exit 1
fi

# Clear Next.js cache
echo "🗑️  Clearing .next cache..."
rm -rf .next

# Also clear node_modules cache if it exists
if [ -d "node_modules/.cache" ]; then
    echo "🗑️  Clearing node_modules cache..."
    rm -rf node_modules/.cache
fi

echo "✅ Cache cleared!"
echo ""
echo "🚀 Now start the dev server:"
echo "   npm run dev"
echo ""
echo "The Next.js chunks will be regenerated automatically."





