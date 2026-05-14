"""Centralized secrets retrieval — env var first, then AWS Secrets Manager.

Usage:
    from app.core.secrets import get_secret
    api_key = get_secret("ease-dashboard/fireflies-api-key", "key")

The value is cached in-memory after first retrieval.
"""
from __future__ import annotations

import json
import logging
import os
from functools import lru_cache

logger = logging.getLogger(__name__)

_AWS_REGION = "us-east-1"


@lru_cache(maxsize=32)
def _fetch_from_secrets_manager(secret_id: str) -> dict:
    """Fetch a secret from AWS Secrets Manager. Cached permanently per process.

    Accepts either JSON-structured secrets (``{"key": "..."}``) or plain-string
    secrets — when the SecretString isn't valid JSON we wrap it in a dict under
    every common key name the callers ask for so a plain-string secret still
    resolves cleanly. That's safer than silently returning empty (which used
    to yield cryptic 500s downstream).
    """
    try:
        import boto3
        client = boto3.client("secretsmanager", region_name=_AWS_REGION)
        response = client.get_secret_value(SecretId=secret_id)
        raw = response.get("SecretString", "") or ""
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            # Plain-string secret — expose it under the common key names
            # callers use ("key", "value", "secret", "token") so a single
            # path through get_secret() keeps working.
            value = raw.strip()
            return {"key": value, "value": value, "secret": value, "token": value}
    except Exception:
        logger.warning("Secrets Manager fetch failed for %s", secret_id, exc_info=True)
        return {}


def invalidate_secret_cache(secret_id: str | None = None) -> None:
    """Clear the secrets cache so the next get_secret() re-fetches.

    Useful during rotation or after a secret was added mid-process — without
    this the @lru_cache would keep returning the stale (often empty) value
    until the container restarts.
    """
    if secret_id is None:
        _fetch_from_secrets_manager.cache_clear()
    else:
        # lru_cache doesn't support per-key invalidation; clearing all is
        # safe because there are few secrets and they're cheap to refetch.
        _fetch_from_secrets_manager.cache_clear()


def get_secret(
    secret_id: str,
    key: str,
    *,
    env_var: str | None = None,
) -> str:
    """Retrieve a secret value.

    Resolution order:
    1. Environment variable (if ``env_var`` is provided)
    2. AWS Secrets Manager (``secret_id`` → JSON → ``key``)
    3. Empty string (caller should handle missing value)

    Args:
        secret_id: AWS Secrets Manager secret ID (e.g. "ease-dashboard/service-key")
        key: JSON key within the secret payload (e.g. "key")
        env_var: Optional environment variable name to check first
    """
    # 1. Check env var override
    if env_var:
        value = os.environ.get(env_var, "")
        if value:
            return value

    # 2. Try Secrets Manager
    secret_data = _fetch_from_secrets_manager(secret_id)
    value = secret_data.get(key, "")
    if value:
        return value

    return ""
