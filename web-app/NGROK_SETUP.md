# ngrok Setup Guide

## Quick Setup (2 minutes)

### Step 1: Sign Up for Free ngrok Account

1. **Go to ngrok signup:**
   - Visit: https://dashboard.ngrok.com/signup
   - Sign up with your email (it's free)
   - Verify your email if needed

### Step 2: Get Your Authtoken

1. **After signing up, go to:**
   - https://dashboard.ngrok.com/get-started/your-authtoken
   - Or: Dashboard → Your Authtoken

2. **Copy your authtoken:**
   - It looks like: `2abc123def456ghi789jkl012mno345pq_6rs789tuv012wxy345zab678cde901`
   - Click "Copy" button

### Step 3: Configure ngrok

Run this command (replace with your actual authtoken):

```bash
ngrok config add-authtoken YOUR_AUTHTOKEN_HERE
```

For example:
```bash
ngrok config add-authtoken 2abc123def456ghi789jkl012mno345pq_6rs789tuv012wxy345zab678cde901
```

### Step 4: Test ngrok

```bash
cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"
npm run ngrok
```

You should now see:
```
Session Status                online
Account                       your-email@example.com
Forwarding                    https://abc123.ngrok.io -> http://localhost:3000
```

---

## Alternative: Use ngrok Without Account (Limited)

If you want to test quickly without signing up, you can use the ngrok binary directly, but it has limitations. The free account is recommended.

---

## After Setup

Once ngrok is working:

1. ✅ Keep ngrok running in one terminal
2. ✅ Keep your dev server running in another terminal
3. ✅ Copy the ngrok Forwarding URL
4. ✅ Use it to configure the webhook in Clerk Dashboard



