# Login Debugging Guide

## Test Credentials
- Username: `admin`
- Password: `admin123`

## How to Debug

1. **Open Browser Console** (F12 or Cmd+Option+I)
2. **Try logging in** and watch for these console messages:
   - `🔐 PERFORMING LOGIN:` - Login function was called
   - `✅ USER FOUND:` - User credentials matched
   - `✅ User stored in localStorage` - User data saved
   - `✅ Verified: User is in localStorage` - Verification successful
   - `✅ Login successful, redirecting...` - About to redirect

3. **Check localStorage**:
   - Open Console
   - Type: `localStorage.getItem('user')`
   - Should return a JSON string with user data

4. **If login doesn't work**:
   - Check for JavaScript errors in console
   - Verify localStorage is not blocked
   - Check if redirect is happening but dashboard redirects back

## Quick Test

Run this in browser console to manually set user:
```javascript
localStorage.setItem('user', JSON.stringify({
  id: '1',
  username: 'admin',
  email: 'admin@easecompliance.com',
  firstName: 'Admin',
  lastName: 'User',
  role: 'admin',
  title: 'Administrator',
  department: 'IT'
}))
window.location.href = '/dashboard'
```








