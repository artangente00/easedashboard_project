# Invitation System Documentation

This document describes the invitation system for EASE team members and client users.

## Overview

The invitation system allows:
- **EASE team members** to invite other EASE team members (requires invitation)
- **Client admins** to invite their own team members (email must match client domain)
- **Automatic linking** for client users who sign up with matching email domains

## User Signup Flows

### 1. EASE Team Member (Invited)

**Flow:**
1. EASE admin creates invitation via API or UI
2. Invitation email sent via Clerk
3. User clicks invitation link and signs up
4. Webhook checks for invitation → Finds invitation
5. User created with `is_ease_team = true`, `client_id = null`
6. User added to "EASE Internal" Clerk organization
7. User can access all clients

**If EASE user signs up WITHOUT invitation:**
- User created but `is_ease_team = false`, `client_id = null`
- User redirected to `/ease-signup-blocked` page
- Cannot access system until invited by EASE admin

### 2. Client User (Self-Signup)

**Flow:**
1. User signs up with company email (e.g., `john@acmecorp.com`)
2. Webhook extracts domain: `acmecorp.com`
3. System finds matching client
4. Role assignment:
   - If email matches `primary_contact_email` → `client_admin`
   - Else if first user for client → `client_admin`
   - Otherwise → `client_viewer`
5. User linked to client and added to client's Clerk organization
6. User can only access their client's data

**Domain Validation:**
- Must be exact match (no subdomains)
- Blocked domains (gmail.com, yahoo.com, etc.) → User created unlinked
- Multiple clients with same domain → User created unlinked (security)

### 3. Client User (Invited)

**Flow:**
1. Client admin creates invitation via API or UI
2. Email validated: Must match client domain exactly
3. Invitation email sent via Clerk
4. User clicks invitation link and signs up
5. Webhook checks for invitation → Finds invitation
6. User created with specified role and linked to client
7. User added to client's Clerk organization

## API Endpoints

### POST /api/invitations

Create a new invitation.

**Permissions:**
- EASE team (super_admin, admin, team_member) can invite anyone
- Client admins can only invite users with their client's domain

**Request Body:**
```json
{
  "email": "user@example.com",
  "role": "client_admin" | "client_viewer" | "super_admin" | "admin" | "team_member",
  "clientId": "uuid" // Optional, required for client user invitations
}
```

**Response:**
```json
{
  "invitation": { ... },
  "token": "invitation_token"
}
```

### GET /api/invitations

List pending invitations.

**Permissions:**
- EASE team can see all invitations
- Client admins can only see invitations for their client

### GET /api/invitations/[token]

Get invitation details by token.

### POST /api/invitations/[token]/accept

Mark invitation as accepted (called automatically by webhook).

## Domain Configuration

### EASE Domains
- `easeca.com` - EASE company domain

### Blocked Domains
Common email providers are blocked to prevent personal email signups:
- gmail.com, yahoo.com, hotmail.com, outlook.com, aol.com, icloud.com, etc.

Users with blocked domains are created but remain unlinked until manually linked by EASE team.

## Invitation Table Schema

```sql
CREATE TABLE invitations (
  id UUID PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  client_id UUID REFERENCES clients(id),
  is_ease_team BOOLEAN DEFAULT false,
  invited_by TEXT NOT NULL, -- clerk_user_id
  status TEXT DEFAULT 'pending', -- pending, accepted, expired, cancelled
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_by TEXT, -- clerk_user_id
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Error Handling

### EASE User Without Invitation
- User created in database but unlinked
- Redirected to `/ease-signup-blocked` page
- Must contact EASE admin for invitation

### Blocked Domain
- User created but `client_id = null`
- Cannot access any client data
- EASE team can manually link if needed

### Multiple Clients with Same Domain
- Security measure: User created unlinked
- EASE team must manually resolve and link to correct client
- This should not happen if domain validation is correct

## Best Practices

1. **Always invite EASE team members** - Don't let them self-signup
2. **Use exact domain matching** - No subdomains for client invitations
3. **Validate client domains** - Ensure each client has unique email domain
4. **Monitor unlinked users** - Check for users who need manual linking
5. **Set appropriate roles** - Use invitation system to set correct roles from start



