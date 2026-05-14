# Finding Your Supabase Connection String

You're on the Database Settings page. Here's where to find the connection string:

## Option 1: Database Settings Page (Current Page)

1. **Scroll down** on the Database Settings page
2. Look for a section called **"Connection string"** or **"Connection info"**
3. You should see options like:
   - **URI** (Direct connection)
   - **Connection pooling** (Recommended)
     - Session mode
     - Transaction mode

## Option 2: API Settings Page (Alternative)

If you don't see it on Database Settings:

1. Click **Settings** in the left sidebar (gear icon)
2. Click **API** (under Project Settings)
3. Scroll down to find **"Connection string"** section
4. Look for **"Connection pooling"** → **"Session mode"**

## What You're Looking For

The connection string will look like:

```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
```

Or it might be shown in separate fields:
- Host
- Port
- Database
- User
- Password

## If You See Separate Fields

If Supabase shows the connection details in separate fields instead of a single string, you can construct it like this:

```
postgresql://postgres.[PROJECT-REF]:[PASSWORD]@[HOST]:[PORT]/postgres?pgbouncer=true
```

## Need Help?

If you can't find it, you can also:
1. Click **"Reset database password"** to set a new password
2. Then we can construct the connection string manually

Let me know what you see on the page!












