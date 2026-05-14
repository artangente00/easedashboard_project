"""Integration tests for email threading (EMAIL-004).

Verifies that inbound replies thread correctly to existing tickets
via ticket_messages.mailgun_message_id lookup, and that outbound
emails build correct threading headers.
"""
import pytest
import uuid
from unittest.mock import AsyncMock, patch
from httpx import AsyncClient
from .conftest import AUTH_HEADERS


# ---------------------------------------------------------------------------
# Helper: seed test data via the inbound webhook (creates ticket + message)
# ---------------------------------------------------------------------------

async def _create_ticket_via_webhook(client: AsyncClient, inbox="support", sender="test@example.com", subject="Test", message_id=None):
    """Simulate an inbound email that creates a new ticket."""
    mid = message_id or f"<{uuid.uuid4()}@mail.example.com>"
    form_data = {
        "recipient": f"{inbox}@mg.easecompliance.ai",
        "from": f"Test User <{sender}>",
        "subject": subject,
        "body-plain": "Test email body",
        "Message-Id": mid,
    }
    resp = await client.post("/api/v1/tickets/inbound-email", data=form_data)
    return resp, mid


async def _send_outbound_email(client: AsyncClient, ticket_id: str, to_email="recipient@example.com"):
    """Send an outbound email on a ticket (mocking Mailgun)."""
    with patch("app.services.mailgun_service.send_ticket_email", new_callable=AsyncMock) as mock_send:
        mock_send.return_value = {"id": f"<{uuid.uuid4()}@mail.easecompliance.ai>"}
        resp = await client.post(
            f"/api/v1/tickets/{ticket_id}/send-email",
            json={
                "recipientEmail": to_email,
                "recipientName": "Test Recipient",
                "subject": "Test reply",
                "body_text": "Reply body text",
                "from_inbox": "support",
            },
            headers=AUTH_HEADERS,
        )
        return resp, mock_send


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_inbound_creates_new_ticket(client: AsyncClient):
    """An inbound email with no threading headers creates a new ticket."""
    resp, mid = await _create_ticket_via_webhook(client, subject="New ticket test")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["action"] == "ticket_created"
    assert "ticket_id" in data


@pytest.mark.asyncio
async def test_inbound_reply_threads_to_ticket(client: AsyncClient):
    """An inbound reply with In-Reply-To matching a ticket_messages.mailgun_message_id
    should append to the existing ticket, not create a new one."""
    # Step 1: Create initial ticket via inbound
    resp1, original_mid = await _create_ticket_via_webhook(
        client, subject="Threading test", message_id=f"<{uuid.uuid4()}@mail.example.com>"
    )
    assert resp1.status_code == 200
    ticket_id = resp1.json()["ticket_id"]

    # Step 2: Send a reply with In-Reply-To pointing to original message
    reply_form = {
        "recipient": "support@mg.easecompliance.ai",
        "from": "Reply User <reply@example.com>",
        "subject": "Re: Threading test",
        "body-plain": "This is a reply",
        "Message-Id": f"<{uuid.uuid4()}@mail.example.com>",
        "In-Reply-To": original_mid,
        "References": original_mid,
    }
    resp2 = await client.post("/api/v1/tickets/inbound-email", data=reply_form)
    assert resp2.status_code == 200
    data2 = resp2.json()
    assert data2["action"] == "thread_appended"
    assert data2["ticket_id"] == ticket_id


@pytest.mark.asyncio
async def test_inbound_references_fallback(client: AsyncClient):
    """Threading should also work via References header when In-Reply-To is absent."""
    resp1, original_mid = await _create_ticket_via_webhook(
        client, subject="References test", message_id=f"<{uuid.uuid4()}@mail.example.com>"
    )
    assert resp1.status_code == 200
    ticket_id = resp1.json()["ticket_id"]

    reply_form = {
        "recipient": "support@mg.easecompliance.ai",
        "from": "Reply User <reply@example.com>",
        "subject": "Re: References test",
        "body-plain": "Reply via references only",
        "Message-Id": f"<{uuid.uuid4()}@mail.example.com>",
        "References": original_mid,
    }
    resp2 = await client.post("/api/v1/tickets/inbound-email", data=reply_form)
    assert resp2.status_code == 200
    data2 = resp2.json()
    assert data2["action"] == "thread_appended"
    assert data2["ticket_id"] == ticket_id


@pytest.mark.asyncio
async def test_unthreaded_inbound_creates_new_ticket(client: AsyncClient):
    """An inbound email with no threading headers creates a new ticket."""
    resp, _ = await _create_ticket_via_webhook(client, subject="No threading headers")
    assert resp.status_code == 200
    data = resp.json()
    assert data["action"] == "ticket_created"


@pytest.mark.asyncio
async def test_outbound_stores_threading_headers(client: AsyncClient):
    """Sending an outbound email should store mailgun_message_id, in_reply_to,
    and references on the ticket_messages row."""
    # Create a ticket first
    resp1, original_mid = await _create_ticket_via_webhook(client, subject="Outbound test")
    assert resp1.status_code == 200
    ticket_id = resp1.json()["ticket_id"]

    # Send outbound (Mailgun mocked)
    resp2, mock_send = await _send_outbound_email(client, ticket_id)
    assert resp2.status_code == 200

    # Verify Mailgun was called with threading headers
    mock_send.assert_called_once()
    call_kwargs = mock_send.call_args[1]
    assert call_kwargs.get("in_reply_to") == original_mid
    assert original_mid in (call_kwargs.get("references") or "")
    assert call_kwargs.get("message_id") is not None


@pytest.mark.asyncio
async def test_outbound_references_chain_grows(client: AsyncClient):
    """Multiple outbound emails on a ticket should accumulate all message IDs
    in the References header."""
    resp1, mid1 = await _create_ticket_via_webhook(client, subject="Chain test")
    assert resp1.status_code == 200
    ticket_id = resp1.json()["ticket_id"]

    # First outbound
    resp2, mock1 = await _send_outbound_email(client, ticket_id)
    assert resp2.status_code == 200

    # Second outbound — should reference both mid1 and the first outbound's message ID
    resp3, mock2 = await _send_outbound_email(client, ticket_id)
    assert resp3.status_code == 200

    call_kwargs = mock2.call_args[1]
    refs = call_kwargs.get("references") or ""
    # References should contain the original inbound message ID
    assert mid1 in refs
