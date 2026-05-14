"""Tests for shared Pydantic validators and annotated types."""
import re

import pytest
from pydantic import BaseModel, ValidationError

from app.core.validators import (
    LongText,
    SafeName,
    SafeStr,
    ShortStr,
    StateCode,
    UUID_PATTERN,
)


class SafeStrModel(BaseModel):
    value: SafeStr


class SafeNameModel(BaseModel):
    value: SafeName


class ShortStrModel(BaseModel):
    value: ShortStr


class LongTextModel(BaseModel):
    value: LongText


class StateCodeModel(BaseModel):
    value: StateCode


class TestSafeStr:
    def test_accepts_normal_string(self):
        m = SafeStrModel(value="Hello world")
        assert m.value == "Hello world"

    def test_rejects_single_quote(self):
        with pytest.raises(ValidationError, match="forbidden characters"):
            SafeStrModel(value="Robert'; DROP TABLE users;--")

    def test_rejects_double_quote(self):
        with pytest.raises(ValidationError, match="forbidden characters"):
            SafeStrModel(value='value"injection')

    def test_rejects_semicolon(self):
        with pytest.raises(ValidationError, match="forbidden characters"):
            SafeStrModel(value="value; DROP TABLE")

    def test_rejects_sql_comment(self):
        with pytest.raises(ValidationError, match="forbidden characters"):
            SafeStrModel(value="value--comment")

    def test_rejects_block_comment_open(self):
        with pytest.raises(ValidationError, match="forbidden characters"):
            SafeStrModel(value="value/*comment")

    def test_rejects_block_comment_close(self):
        with pytest.raises(ValidationError, match="forbidden characters"):
            SafeStrModel(value="value*/comment")

    def test_enforces_max_length(self):
        with pytest.raises(ValidationError):
            SafeStrModel(value="a" * 501)

    def test_allows_max_length(self):
        m = SafeStrModel(value="a" * 500)
        assert len(m.value) == 500


class TestSafeName:
    def test_enforces_200_char_limit(self):
        with pytest.raises(ValidationError):
            SafeNameModel(value="a" * 201)

    def test_allows_200_chars(self):
        m = SafeNameModel(value="a" * 200)
        assert len(m.value) == 200


class TestShortStr:
    def test_enforces_100_char_limit(self):
        with pytest.raises(ValidationError):
            ShortStrModel(value="a" * 101)


class TestLongText:
    def test_allows_long_text_without_sql_check(self):
        m = LongTextModel(value="It's a beautiful day; isn't it?")
        assert "'" in m.value

    def test_enforces_10000_char_limit(self):
        with pytest.raises(ValidationError):
            LongTextModel(value="a" * 10001)


class TestStateCode:
    def test_accepts_valid_state(self):
        m = StateCodeModel(value="CA")
        assert m.value == "CA"

    def test_rejects_lowercase(self):
        with pytest.raises(ValidationError):
            StateCodeModel(value="ca")

    def test_rejects_too_long(self):
        with pytest.raises(ValidationError):
            StateCodeModel(value="CAL")

    def test_rejects_too_short(self):
        with pytest.raises(ValidationError):
            StateCodeModel(value="C")

    def test_rejects_numbers(self):
        with pytest.raises(ValidationError):
            StateCodeModel(value="C1")


class TestUUIDPattern:
    def test_matches_valid_uuid(self):
        assert re.match(UUID_PATTERN, "550e8400-e29b-41d4-a716-446655440000")

    def test_matches_uppercase_uuid(self):
        assert re.match(UUID_PATTERN, "550E8400-E29B-41D4-A716-446655440000")

    def test_rejects_invalid_uuid(self):
        assert not re.match(UUID_PATTERN, "not-a-uuid")

    def test_rejects_short_uuid(self):
        assert not re.match(UUID_PATTERN, "550e8400-e29b-41d4-a716")
