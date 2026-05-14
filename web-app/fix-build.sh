#!/bin/bash

echo "🔧 Fixing Next.js build issues..."
echo ""

cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"

# Find and kill all Next.js dev server processes
echo "🛑 Stopping all Next.js dev servers..."
pkill -f "next dev" || echo "   (No dev servers found)"
sleep 2

# Verify they're stopped
if pgrep -f "next dev" > /dev/null; then
    echo "⚠️  Warning: Some Next.js processes are still running"
    echo "   Please manually stop them with: pkill -f 'next dev'"
    echo ""
else
    echo "✅ All Next.js dev servers stopped"
    echo ""
fi

# Clear Next.js cache
echo "🗑️  Clearing .next build cache..."
rm -rf .next
echo "✅ Cache cleared"
echo ""

# Clear node_modules cache if it exists
if [ -d "node_modules/.cache" ]; then
    echo "🗑️  Clearing node_modules cache..."
    rm -rf node_modules/.cache
    echo "✅ Node modules cache cleared"
    echo ""
fi

echo "✅ Done!"
echo ""
echo "🚀 Now start a fresh dev server:"
echo "   npm run dev"
echo ""
echo "The build will regenerate all necessary files."





