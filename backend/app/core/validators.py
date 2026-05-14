"""Shared Pydantic validators and annotated types for API input validation."""
from __future__ import annotations

from typing import Annotated

from pydantic import AfterValidator, Field, StringConstraints


def _check_no_sql_chars(v: str) -> str:
    """Reject strings containing SQL metacharacters in name-like fields."""
    if any(ch in v for ch in ("'", '"', ";", "--", "/*", "*/")):
        raise ValueError("Input contains forbidden characters")
    return v


SafeStr = Annotated[str, StringConstraints(max_length=500), AfterValidator(_check_no_sql_chars)]
SafeName = Annotated[str, StringConstraints(max_length=200), AfterValidator(_check_no_sql_chars)]
ShortStr = Annotated[str, StringConstraints(max_length=100), AfterValidator(_check_no_sql_chars)]
LongText = Annotated[str, StringConstraints(max_length=10000)]
StateCode = Annotated[str, StringConstraints(min_length=2, max_length=2, pattern=r'^[A-Z]{2}$')]
EmailStr = Annotated[str, StringConstraints(max_length=320)]
PageParam = Annotated[int, Field(ge=1, le=10000)]
PerPageParam = Annotated[int, Field(ge=1, le=100)]

UUID_PATTERN = r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
