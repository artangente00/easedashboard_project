# Mapbox Setup Guide

The Examinations View includes an interactive US states map powered by Mapbox. To enable this feature, you need to set up a Mapbox access token.

## Getting a Mapbox Access Token

1. **Create a Mapbox Account** (if you don't have one):
   - Go to [https://account.mapbox.com/](https://account.mapbox.com/)
   - Sign up for a free account

2. **Get Your Access Token**:
   - Once logged in, navigate to your account page
   - Scroll down to the "Access tokens" section
   - Copy your default public token (starts with `pk.`)

3. **Add Token to Environment Variables**:
   - Create or edit your `.env.local` file in the `web-app` directory
   - Add the following line:
     ```
     NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.your_token_here
     ```

4. **Restart Your Development Server**:
   - Stop your current dev server (Ctrl+C)
   - Run `npm run dev` again to load the new environment variable

## Map Features

The interactive map includes:
- **Color-coded states** based on exam status:
  - 🔴 Red: Response Due / Critical
  - 🟠 Orange: Fieldwork / Ongoing
  - 🟡 Yellow: Upcoming / Scheduled
  - 🟢 Green: Closed
  - ⚪ Gray: No Exams
- **Clickable states** to filter exams by state
- **Toggle labels** to show/hide state names
- **Responsive design** that works on all screen sizes

## Free Tier Limits

Mapbox offers a generous free tier:
- 50,000 map loads per month
- Perfect for development and small to medium deployments
- No credit card required for the free tier

## Troubleshooting

If the map doesn't appear:
1. Check that `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` is set in `.env.local`
2. Verify the token starts with `pk.` (public token)
3. Ensure you've restarted your dev server after adding the token
4. Check the browser console for any error messages

## Production Deployment

When deploying to production (e.g., Vercel):
1. Add `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` to your environment variables in your hosting platform
2. The token will be automatically included in your build





