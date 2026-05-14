from __future__ import annotations

import math
from datetime import datetime
from typing import Generic, Optional, TypeVar
from uuid import UUID

from pydantic import BaseModel, ConfigDict

T = TypeVar("T")


def paginated_response(items: list, total: int, page: int, per_page: int) -> dict:
    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }
# ---------------------------------------------------------------------------
# Pagination helpers
# ---------------------------------------------------------------------------

DEFAULT_PER_PAGE = 25
MAX_PER_PAGE = 100


class PaginationParams(BaseModel):
    page: int = 1
    per_page: int = DEFAULT_PER_PAGE


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    per_page: int
    total_pages: int

    model_config = ConfigDict(from_attributes=True)


def paginated_response(
    items: list,
    total: int,
    page: int,
    per_page: int,
) -> dict:
    """Build a PaginatedResponse-shaped dict from raw values."""
    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


# ---------------------------------------------------------------------------
# Single-object wrapper
# ---------------------------------------------------------------------------


class SingleResponse(BaseModel, Generic[T]):
    data: T


# ---------------------------------------------------------------------------
# Error response
# ---------------------------------------------------------------------------


class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
    code: str = "error"


# ---------------------------------------------------------------------------
# Misc
# ---------------------------------------------------------------------------


class MessageResponse(BaseModel):
    message: str


class BaseResponseSchema(BaseModel):
    id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
