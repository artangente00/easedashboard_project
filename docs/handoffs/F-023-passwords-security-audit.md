# F-023 — Passwords Tab Security Audit

**Author:** code audit, 2026-05-06
**Code paths audited:**
- `backend/app/api/v1/endpoints/credentials.py` (243 LOC)
- `backend/app/models/client.py:300-331` (ClientCredential model)
- `backend/app/core/config.py:37-38` (encryption key)
- `web-app/components/client/LoginsView.tsx` (646 LOC)
- `web-app/components/ClientTabs.tsx:82,97` (tab visibility)
- `web-app/app/api/clients/[id]/credentials/route.ts` (Next.js proxy)

---

## TL;DR

**The encryption already exists** (Fernet symmetric, key in `CREDENTIAL_ENCRYPTION_KEY` env var) and writes are admin-gated. The audit finds **one real security gap, two compliance gaps, and one defense-in-depth gap**:

1. 🔴 **Critical: GET endpoint has no admin role-gate.** A client-portal user (`client_admin`/`client_viewer`) can't see Passwords in the UI (frontend redirects them away), but they CAN hit `GET /api/clients/{id}/credentials` directly via curl/fetch with their JWT and receive decrypted plaintext for all credentials in their tenant. **Privilege escalation.**

2. 🟡 No audit logging on credential reads. SOC2/SOX-style compliance evidence is missing.

3. 🟡 Encryption key in plain env var (single key, no rotation, no per-tenant separation). If the key leaks, every credential ever stored is compromised.

4. 🟡 Backend always returns plaintext, even when UI hides it behind a toggle. Plaintext sits in browser memory and network logs unnecessarily.

**Recommended order:** Fix #1 today (~30 min). Decide on #2 + #4 (each <1hr). Plan #3 as a separate effort.

---

## Current state

### Encryption

| Aspect | Implementation | Status |
|---|---|---|
| Algorithm | Fernet (AES-128-CBC + HMAC-SHA256) via `cryptography.fernet` | ✓ Strong |
| Key source | `settings.CREDENTIAL_ENCRYPTION_KEY` env var | ⚠ Single key |
| Key rotation | None — key change would orphan all stored ciphertexts | ⚠ Manual |
| Decrypt failure handling | Returns `"••••••••"` (silent fallback) — see `_decrypt()` line 44 | ⚠ Hides corruption |
| Column | `client_credentials.password_encrypted` (String, NOT NULL) | ✓ |

### Authorization

| Endpoint | Auth context | Role gate | Status |
|---|---|---|---|
| `GET /clients/{id}/credentials` | `set_tenant_context_internal` (authn only) | **none** | 🔴 |
| `POST /clients/{id}/credentials` | `set_tenant_context_team` | `is_admin` → 403 | ✓ |
| `PATCH /clients/{id}/credentials/{cred}` | `set_tenant_context_team` | `is_admin` → 403 | ✓ |
| `DELETE /clients/{id}/credentials/{cred}` | `set_tenant_context_team` | `is_admin` → 403 | ✓ |

### Frontend exposure

- `ClientTabs.tsx:97` — `clientAllowedTabIds = ['ccc', 'overview', 'tasks', 'tickets', 'documents']`. Passwords tab is **not** in the allowlist; client users get redirected away (line 131-135 useEffect).
- `LoginsView.tsx:364` — even when "show password" is toggled, `isClientViewer` users still see `••••••••`. UI-level only.
- The backend returns plaintext to all callers regardless of UI state.

---

## Threat model

| Actor | UI access? | API access? | Currently exposed? |
|---|---|---|---|
| Anonymous | ✗ | ✗ (auth middleware) | No |
| EASE staff (admin/team_member) | ✓ | ✓ | Plaintext, no audit log |
| `client_admin` / `client_viewer` | ✗ (frontend redirect) | **✓ (direct API call)** | 🔴 **All credentials in their tenant, plaintext** |
| Cross-tenant leak | ✗ (RLS) | ✗ (RLS) | No |

The `client_admin`/`client_viewer` exposure requires them to either (a) inspect the network tab and replay the call, or (b) write a `curl` against `easecompliance.ai/api/clients/{their_client_id}/credentials` with their JWT cookie. Either is trivial.

---

## Decision points

### A. Read-side role-gate (urgent — fix today)

**Problem:** GET `/clients/{id}/credentials` has no role check.

**Options:**

| Option | Behavior | Effort |
|---|---|---|
| **A1** | Require `is_admin` (matches POST/PATCH/DELETE) | ~10 min |
| A2 | Require `is_team_member` (lets non-admin EASE staff read) | ~10 min |
| A3 | Require `is_admin` OR (is_client_admin AND own tenant) | ~20 min |

**Recommendation: A1.** Mirrors the existing write-side role-gate, message format already canonical (`"Admin role required to read credentials"`), and the UI is already locked to admin-only via the tab visibility list. Client-portal users gain nothing from being able to read these — the tab isn't their workflow.

If A3 is what you want (giving client_admin access for their own tenant), say so and I'll wire it up — but the UI doesn't currently expose this so client_admin would get a tab that doesn't exist.

### B. Audit logging on credential reads

**Problem:** No record of who read which credentials when. SOC2 / SOX / PCI-DSS-adjacent compliance evidence is missing.

**Options:**

| Option | Behavior | Effort |
|---|---|---|
| **B1** | Log each `list_credentials` call to `audit_logs` table — user_id, client_id, action="VIEW_CREDENTIALS", count of credentials, timestamp | ~30 min |
| B2 | Log each individual credential reveal (PATCH adds `lastViewedAt`, `lastViewedBy` columns) | ~1 hr |
| B3 | Don't log; rely on infra-level logging (CloudWatch on /api routes) | 0 |

**Recommendation: B1.** Already have `audit_logs` infrastructure (used by activity-logs feature). Per-call granularity is enough for "who saw what when" forensics. Per-credential granularity (B2) is overkill unless you have a specific compliance ask.

### C. Encryption key management

**Problem:** Single env var, no rotation, no per-tenant compartmentalization.

**Options:**

| Option | Behavior | Effort |
|---|---|---|
| C1 | Move key to AWS Secrets Manager, fetch on app boot | ~2 hr |
| C2 | Add envelope encryption: AWS KMS Customer Master Key wraps a per-credential DEK | ~1 day |
| C3 | Per-tenant keys: each `clients` row gets its own Fernet key (KMS-wrapped), stored in `clients.encryption_key_arn` | ~2 days |

**Recommendation: C1 short-term, C2 medium-term.** C1 is a quick win — Secrets Manager rotation policies, IAM-gated access, audit trail. C2 gives you fine-grained re-encryption ability and KMS audit trail per credential. C3 is the full enterprise/SOC2 posture but is the biggest lift.

This is the largest item in the audit. Recommend deferring to a focused effort with proper migration planning (existing rows need re-encryption when key model changes).

### D. Frontend: don't send plaintext to UIs that don't display it

**Problem:** GET always returns decrypted plaintext. UIs that mask passwords receive it anyway.

**Options:**

| Option | Behavior | Effort |
|---|---|---|
| **D1** | Backend masks unless `?reveal=true` query param. UI passes reveal=true only when user clicks "show". Audit log when revealed. | ~45 min |
| D2 | Per-credential reveal endpoint: `POST /credentials/{id}/reveal` returns plaintext + audit log entry | ~1 hr |
| D3 | Status quo: always return plaintext | 0 |

**Recommendation: D1.** Cleanest defense-in-depth. Plaintext only travels the wire when explicitly revealed; pairs naturally with B1 audit logging (audit row written only on reveal).

---

## Suggested execution order

1. **Today (this PR)**: A1 + B1 + D1. Three small backend changes + one tiny frontend change. ~2 hr total. Closes the privilege-escalation gap, adds audit trail, and trims plaintext-on-wire.
2. **Next sprint**: C1. Move key to Secrets Manager. Pure infra change, no migration.
3. **Quarter goal**: C2 or C3. Full envelope encryption with per-credential or per-tenant keys.

If you want me to ship #1 now (A1 + B1 + D1), say go. I'll implement all three in one PR with the canonical message format and audit-log shape, run typecheck, and have it ready for live verification on prod.
