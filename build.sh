#!/bin/bash
set -e

echo "🧹 Cleaning up old builds and cached files..."
rm -rf .next

echo "🔍 Searching for conflicting route.ts files..."
if find app/auth/callback -name "route.ts" 2>/dev/null | grep -q .; then
  echo "⚠️  Found route.ts file in auth/callback, removing..."
  find app/auth/callback -name "route.ts" -delete
  echo "✅ Removed conflicting route.ts"
else
  echo "✅ No conflicting route.ts found"
fi

echo "📦 Building Next.js application..."
npx next build

echo "✅ Build completed successfully!"
