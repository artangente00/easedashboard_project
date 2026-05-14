# Debug Task Filtering Issue

## Problem
Tasks created from client profile are not showing up in the Tasks tab for that client.

## Debug Steps

1. **Check Browser Console (F12)**
   - Look for `[AddEditTaskModal]` logs when creating a task
   - Look for `[TasksView]` logs when loading tasks
   - Check for any errors

2. **Check Server Logs/Console**
   - Look for `[POST /api/tasks]` logs when creating a task
   - Look for `[GET /api/tasks]` logs when fetching tasks
   - Check the WHERE clause structure being generated
   - Check if tasks are found

3. **Verify Task Creation**
   - When creating a task from client profile:
     - Does it require a service order? (Yes - check if service order is selected)
     - Is the clientId being sent in the payload?
     - Is the task being saved successfully?

4. **Verify Task Fetching**
   - When loading the Tasks tab:
     - Is clientId being passed in the query params?
     - What WHERE clause is being generated?
     - Are any tasks being returned?

## Expected Behavior

When a task is created from client profile with:
- Task Context: "Client Service Order"
- Client: Selected (from client profile)
- Service Order: Required (must be selected)

The task should:
1. Be saved with `clientId` set to the client's ID
2. Appear in the Tasks tab when filtered by that clientId

## Current WHERE Clause Structure

For tab='all-open' with clientId:
```
{
  AND: [
    { status: { notIn: ['DONE', 'CANCELLED'] } },
    {
      OR: [
        { clientId: clientId },
        { project: { clientId: clientId } }
      ]
    }
  ]
}
```

## Debug Logs to Check

### Task Creation
- `[AddEditTaskModal] Saving task:` - Shows payload being sent
- `[POST /api/tasks] Creating task with:` - Shows what's being saved
- `[AddEditTaskModal] Task saved successfully:` - Confirms task was created

### Task Fetching  
- `[TasksView] Fetching tasks from:` - Shows API URL with params
- `[GET /api/tasks] Query params:` - Shows all query parameters
- `[GET /api/tasks] Where clause:` - Shows the WHERE clause structure
- `[GET /api/tasks] Found tasks:` - Shows number of tasks found

## Potential Issues

1. **Service Order Not Selected** - Tasks require a service order when created from client profile
2. **ClientId Not Matching** - The clientId format might not match between creation and filtering
3. **Status Filter Too Restrictive** - Tasks might be in a status that's being filtered out
4. **Query Structure Issue** - The WHERE clause structure might not be working correctly with Prisma

## Quick Test

Try creating a task with:
- Task Context: "Client Service Order"
- Client: Select a client
- Service Order: Select any service order
- Status: "Not Started" or "In Progress"

Then check if it appears in the Tasks tab.





