"""Verify all endpoints require authentication."""
import pytest

def test_license_state_machine():
    from app.api.v1.endpoints.licenses import validate_license_transition
    from fastapi import HTTPException
    # Valid transition
    validate_license_transition("pending", "active")
    # Invalid - terminal state
    with pytest.raises(HTTPException) as exc:
        validate_license_transition("revoked", "active")
    assert exc.value.status_code == 422

def test_task_state_machine():
    from app.api.v1.endpoints.tasks import validate_task_transition
    from fastapi import HTTPException
    validate_task_transition("open", "in_progress")
    with pytest.raises(HTTPException):
        validate_task_transition("completed", "open")

def test_ticket_state_machine():
    from app.api.v1.endpoints.tickets import validate_ticket_transition
    from fastapi import HTTPException
    validate_ticket_transition("open", "in_progress")
    with pytest.raises(HTTPException):
        validate_ticket_transition("closed", "open")

# Endpoints that are intentionally public. Each entry is (filename, function_name)
# and must carry a comment explaining why JWT auth would be wrong here. Adding
# a new entry requires security review — the test fails closed.
_INTENTIONALLY_PUBLIC = {
    # OAuth callback. Called from the redirect popup which has no auth cookies.
    # Security: server-set `state` param + Microsoft single-use auth codes.
    ("microsoft_auth.py", "microsoft_callback_public"),
    # Token-based invitation acceptance. Recipient has no account yet, so JWT
    # is impossible — the random invitation token IS the auth (single-use,
    # server-issued, expires).
    ("invitations.py", "get_invitation_by_token"),
    ("invitations.py", "accept_invitation"),
}


def test_all_endpoints_have_auth():
    import re, glob, os
    missing = []
    for fpath in glob.glob('app/api/v1/endpoints/*.py'):
        src = open(fpath).read()
        fname = os.path.basename(fpath)
        blocks = re.findall(r'@router\.(get|post|put|patch|delete)\([^)]+\)\s*\nasync def (\w+)\(([^{]{0,600}?)\):', src, re.DOTALL)
        for method, name, args in blocks:
            if any(x in name.lower() for x in ['webhook','health']):
                continue
            if (fname, name) in _INTENTIONALLY_PUBLIC:
                continue
            if 'set_tenant_context' not in args and 'current_user' not in args:
                missing.append(f"{fpath}::{name}")
    assert len(missing) == 0, f"Unprotected endpoints: {missing}"
