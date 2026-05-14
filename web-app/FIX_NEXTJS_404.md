# Fix Next.js 404 Errors

The 404 errors for Next.js internal chunks indicate the build cache is corrupted or incomplete.

## Quick Fix Steps:

1. **Stop the dev server** (Ctrl+C in the terminal where it's running)

2. **Clear the Next.js cache:**
   ```bash
   cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"
   rm -rf .next
   ```

3. **Restart the dev server:**
   ```bash
   npm run dev
   ```

4. **If that doesn't work, also clear node_modules cache:**
   ```bash
   rm -rf .next node_modules/.cache
   npm run dev
   ```

## Why this happens:

- Next.js generates these chunks during development
- If the build gets interrupted or corrupted, chunks can be missing
- The dev server should regenerate them automatically

## Alternative: Check if dev server is running properly

Make sure you're running:
```bash
npm run dev
```

And it's listening on the correct port (usually 3000 or 3003 based on the error).





