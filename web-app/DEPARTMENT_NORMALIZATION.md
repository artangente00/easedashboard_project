# Department Normalization Guide

This guide explains how to normalize department names in the HR system to match the standardized department list.

## What is Department Normalization?

Department normalization standardizes department names across all employee records. For example:
- "Audit & Risk Team" → "Audit & Risk"
- "Client Support & Success Team" → "Client Success"
- "MCR/State Filings" → "State Filings / MCR"

## Standardized Departments

The system uses 24 standardized department names:
- Executive
- Operations
- Business Development
- Sales
- Client Success
- Client Support
- Compliance
- Audit & Risk
- BSA/AML Compliance
- Regulatory Affairs
- Licensing
- Training & Development
- Loan Operations
- Loan Auditing
- Marketing Review
- NMLS Auditing
- State Filings / MCR
- Pipeline Management
- IT / Technology
- Finance
- Accounting
- Human Resources
- Legal
- Administration

## How to Normalize Departments

### Option 1: Using the UI (Recommended)

1. Navigate to **HR & Team Management** → **Dashboard**
2. As an admin, you'll see a "Department Management" section at the top
3. Click the **"Normalize Departments"** button
4. Confirm the action
5. The system will update all department names and show a summary

### Option 2: Using the API Endpoint

Make a POST request to `/api/hr/departments/normalize`:

```bash
curl -X POST http://localhost:3000/api/hr/departments/normalize \
  -H "Cookie: your-session-cookie"
```

**Response:**
```json
{
  "success": true,
  "summary": {
    "totalProcessed": 50,
    "updated": 12,
    "unchanged": 38
  },
  "changes": [
    {
      "employeeId": "EMP001",
      "employeeName": "John Doe",
      "oldDepartment": "Audit & Risk Team",
      "newDepartment": "Audit & Risk"
    }
  ],
  "departmentDistribution": {
    "Audit & Risk": 5,
    "Client Success": 8,
    ...
  }
}
```

### Option 3: Using the Script (Command Line)

Run the TypeScript script directly:

```bash
# Using tsx (if installed)
npx tsx scripts/normalize-departments.ts

# Or using ts-node (if installed)
npx ts-node scripts/normalize-departments.ts
```

**Note:** You may need to install `tsx` or `ts-node`:
```bash
npm install --save-dev tsx
# or
npm install --save-dev ts-node
```

## What Gets Normalized?

The normalization function handles:
- Common variations (e.g., "Team" suffix removal)
- Case differences
- Abbreviations (e.g., "HR" → "Human Resources")
- Common misspellings and variations

## Safety

- **Non-destructive**: Only updates department names, doesn't delete or modify other data
- **Reversible**: You can manually change department names back if needed
- **Preview**: The API endpoint returns a list of all changes before applying them
- **Admin-only**: Requires admin or super_admin role

## After Normalization

After normalizing:
1. The org chart will show cleaner, more consistent department names
2. Department filters will work better
3. Reports and analytics will be more accurate
4. New employees will use the standardized dropdown

## Troubleshooting

**Q: Some departments didn't normalize**
A: Custom departments that don't match any standard name will remain unchanged. This is intentional to preserve unique department names.

**Q: Can I undo normalization?**
A: The normalization doesn't store backups, but you can manually edit individual employee records or re-run normalization if you've updated the normalization rules.

**Q: Will this affect existing data?**
A: Only the `department` field in the `employees` table is updated. All other employee data remains unchanged.


