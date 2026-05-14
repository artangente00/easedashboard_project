# Restart Dev Server - Fix 404 Errors

## Current Issue
Multiple 404 errors for Next.js static assets (CSS, JavaScript chunks). This indicates the build cache is corrupted.

## Fix Steps

### 1. Stop All Dev Servers
```bash
pkill -f "next dev"
```

Wait 2-3 seconds to ensure all processes are stopped.

### 2. Clear Build Cache
```bash
cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"
rm -rf .next
rm -rf node_modules/.cache
```

### 3. Start Fresh Dev Server
```bash
npm run dev
```

### 4. Wait for Build to Complete
You should see:
- `✓ Ready in X seconds`
- `- Local: http://localhost:3000` (or 3003)

**Important**: Wait until you see "Ready" before refreshing your browser.

### 5. Hard Refresh Browser
- Mac: `Cmd+Shift+R`
- Windows: `Ctrl+Shift+R`
- Or open in an incognito/private window

## Verify It's Working

After restarting, check:
1. ✅ No 404 errors in console
2. ✅ CSS is loading (page should have proper styling)
3. ✅ JavaScript works (buttons are clickable)
4. ✅ Only ONE dev server process running

## If Issues Persist

1. **Check port conflicts:**
   ```bash
   lsof -i :3000
   lsof -i :3003
   ```

2. **Try different port:**
   ```bash
   PORT=3001 npm run dev
   ```

3. **Check for multiple Node processes:**
   ```bash
   ps aux | grep node
   ```

4. **Reinstall dependencies (last resort):**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   npm run dev
   ```

## Prevention

- Always stop dev server properly (Ctrl+C)
- Don't run multiple dev servers simultaneously
- If dev server crashes, clear .next cache before restarting





