"""Fireflies.ai GraphQL API client."""
from __future__ import annotations

import httpx

FIREFLIES_API_URL = "https://api.fireflies.ai/graphql"

TRANSCRIPTS_QUERY = """
query GetTranscripts($fromDate: DateTime, $toDate: DateTime) {
  transcripts(fromDate: $fromDate, toDate: $toDate) {
    id
    title
    date
    duration
    meeting_link
    organizer_email
    meeting_attendees {
      displayName
      email
      name
    }
    summary {
      overview
      action_items
      keywords
      shorthand_bullet
    }
  }
}
"""


async def get_api_key() -> str:
    from app.core.secrets import get_secret
    return get_secret("ease-dashboard/fireflies-api-key", "key", env_var="FIREFLIES_API_KEY")


async def get_webhook_secret() -> str:
    from app.core.secrets import get_secret
    return get_secret("ease-dashboard/fireflies-webhook-secret", "key", env_var="FIREFLIES_WEBHOOK_SECRET")


async def fetch_transcripts(
    from_date: str | None = None,
    to_date: str | None = None,
) -> list[dict]:
    """Fetch transcripts from Fireflies API."""
    api_key = await get_api_key()
    if not api_key or not api_key.strip():
        # Fail fast with a clear message instead of httpx's cryptic "Illegal
        # header value b'Bearer '". Without the key there's nothing we can do.
        raise RuntimeError(
            "Fireflies API key is not configured. Set FIREFLIES_API_KEY env var "
            "or AWS Secrets Manager 'ease-dashboard/fireflies-api-key' to enable "
            "transcript sync."
        )

    variables: dict = {}
    if from_date:
        variables["fromDate"] = from_date
    if to_date:
        variables["toDate"] = to_date

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            FIREFLIES_API_URL,
            json={"query": TRANSCRIPTS_QUERY, "variables": variables},
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
        )
        if resp.status_code >= 400:
            # Don't blindly raise_for_status — surface the body first so logs
            # show the actual Fireflies error (auth / rate limit / schema /
            # their own 500) instead of just the HTTP status. Trim the key
            # prefix so we never log it.
            body_preview = resp.text[:500] if resp.text else "(empty body)"
            raise RuntimeError(
                f"Fireflies API returned {resp.status_code}. "
                f"Response body: {body_preview}"
            )
        try:
            data = resp.json()
        except Exception as e:
            raise RuntimeError(
                f"Fireflies returned non-JSON response ({resp.status_code}): "
                f"{resp.text[:300]}"
            ) from e
        if "errors" in data:
            raise RuntimeError(f"Fireflies GraphQL error: {data['errors']}")
        return data.get("data", {}).get("transcripts", [])
