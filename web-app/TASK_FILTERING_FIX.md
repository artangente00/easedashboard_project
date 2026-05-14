# Task Filtering Fix for Client View

## Problem
Tasks created under a client profile were not showing up in the Tasks tab for that client.

## Root Cause
The API filtering logic in `/api/tasks/route.ts` was not correctly combining the `clientId` filter with tab-based filters (like 'all-open', 'my-tasks', etc.) and other conditions.

## Solution

### 1. Refactored WHERE Clause Construction
- Simplified the filter combination logic to properly merge clientId filtering with other conditions
- Ensured clientId filter is always applied when provided, using AND logic with existing conditions
- Fixed the structure to work correctly with Prisma's query builder

### 2. Added Debug Logging
- Added console logs to track:
  - Query parameters received
  - WHERE clause structure being built
  - Number of tasks found
  - Sample task clientId values

### 3. Client Filter Structure
When `clientId` is provided, the filter checks for:
- Tasks directly associated with the client (`clientId` field)
- Tasks associated with projects that belong to that client (`project.clientId`)

## How to Test

1. Create a task from a client's Tasks tab
2. The task should appear immediately in the Tasks tab list
3. Check browser console and server logs for debug output showing:
   - The clientId being used
   - The WHERE clause structure
   - Whether tasks are found

## Files Modified

- `web-app/app/api/tasks/route.ts` - Fixed filtering logic and added debug logging

## Next Steps

If tasks still don't show up:
1. Check the console logs to see what WHERE clause is being generated
2. Verify that tasks are being created with the correct `clientId` (check POST logs)
3. Check if there are any Prisma query errors in the server logs





