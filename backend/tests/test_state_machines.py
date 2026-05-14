"""Test state machine transition enforcement."""
import pytest
from httpx import AsyncClient
from .conftest import AUTH_HEADERS

@pytest.mark.asyncio
async def test_license_invalid_transition_rejected(client: AsyncClient):
    """A surrendered license cannot transition to active."""
    from app.api.v1.endpoints.licenses import validate_license_transition
    from fastapi import HTTPException
    with pytest.raises(HTTPException) as exc:
        validate_license_transition("surrendered", "active")
    assert exc.value.status_code == 422

@pytest.mark.asyncio
async def test_license_valid_transition_allowed(client: AsyncClient):
    from app.api.v1.endpoints.licenses import validate_license_transition
    # Should not raise
    validate_license_transition("pending", "active")

@pytest.mark.asyncio
async def test_task_terminal_state_locked(client: AsyncClient):
    from app.api.v1.endpoints.tasks import validate_task_transition
    from fastapi import HTTPException
    with pytest.raises(HTTPException):
        validate_task_transition("completed", "open")

@pytest.mark.asyncio
async def test_ticket_valid_transitions(client: AsyncClient):
    from app.api.v1.endpoints.tickets import validate_ticket_transition
    validate_ticket_transition("open", "in_progress")
    validate_ticket_transition("in_progress", "waiting_on_client")
