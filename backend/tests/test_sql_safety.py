"""Tests for SQL safety utilities."""
import pytest
from fastapi import HTTPException

from app.core.sql_safety import validate_column_names, validate_identifier


class TestValidateIdentifier:
    def test_valid_identifiers(self):
        assert validate_identifier("state_name") == "state_name"
        assert validate_identifier("id") == "id"
        assert validate_identifier("column1") == "column1"
        assert validate_identifier("_private") == "_private"
        assert validate_identifier("CamelCase") == "CamelCase"

    def test_rejects_sql_injection_attempts(self):
        with pytest.raises(HTTPException) as exc:
            validate_identifier("state_name; DROP TABLE users--")
        assert exc.value.status_code == 400

    def test_rejects_spaces(self):
        with pytest.raises(HTTPException):
            validate_identifier("state name")

    def test_rejects_parens(self):
        with pytest.raises(HTTPException):
            validate_identifier("now()")

    def test_rejects_quotes(self):
        with pytest.raises(HTTPException):
            validate_identifier("col'inject")

    def test_rejects_empty_string(self):
        with pytest.raises(HTTPException):
            validate_identifier("")

    def test_rejects_starts_with_digit(self):
        with pytest.raises(HTTPException):
            validate_identifier("1column")

    def test_rejects_dashes(self):
        with pytest.raises(HTTPException):
            validate_identifier("col-name")


class TestValidateColumnNames:
    def test_valid_bond_columns(self):
        cols = ["state_name", "license_name", "notes"]
        result = validate_column_names(cols, "bond_requirements_config")
        assert result == ["state_name", "license_name", "notes"]

    def test_normalizes_to_lowercase(self):
        cols = ["State_Name", "LICENSE_NAME"]
        result = validate_column_names(cols, "bond_requirements_config")
        assert result == ["state_name", "license_name"]

    def test_strips_whitespace(self):
        cols = [" state_name ", "  notes  "]
        result = validate_column_names(cols, "bond_requirements_config")
        assert result == ["state_name", "notes"]

    def test_rejects_unknown_columns(self):
        cols = ["state_name", "malicious_column"]
        with pytest.raises(HTTPException) as exc:
            validate_column_names(cols, "bond_requirements_config")
        assert exc.value.status_code == 400
        assert "malicious_column" in exc.value.detail

    def test_rejects_sql_injection_column(self):
        cols = ["state_name", "notes; DROP TABLE bond_requirements_config--"]
        with pytest.raises(HTTPException) as exc:
            validate_column_names(cols, "bond_requirements_config")
        assert exc.value.status_code == 400

    def test_rejects_unsupported_table(self):
        with pytest.raises(HTTPException) as exc:
            validate_column_names(["col"], "nonexistent_table")
        assert exc.value.status_code == 400
        assert "not supported" in exc.value.detail

    def test_all_tables_have_whitelists(self):
        expected_tables = [
            "bond_requirements_config", "mcr_state_filing_config",
            "state_agency_directory", "obligation_templates",
            "state_rules", "sos_filings",
        ]
        from app.core.sql_safety import BULK_IMPORT_COLUMNS
        for table in expected_tables:
            assert table in BULK_IMPORT_COLUMNS, f"Missing whitelist for {table}"

    def test_filing_config_columns(self):
        cols = ["state_code", "filing_type", "notes"]
        result = validate_column_names(cols, "mcr_state_filing_config")
        assert result == ["state_code", "filing_type", "notes"]

    def test_agency_directory_columns(self):
        cols = ["state_code", "agency_email"]
        result = validate_column_names(cols, "state_agency_directory")
        assert result == ["state_code", "agency_email"]

    def test_obligation_template_columns(self):
        cols = ["state", "license_type", "workflow"]
        result = validate_column_names(cols, "obligation_templates")
        assert result == ["state", "license_type", "workflow"]

    def test_state_rules_columns(self):
        cols = ["state", "state_abbrev", "llc_dom_fee"]
        result = validate_column_names(cols, "state_rules")
        assert result == ["state", "state_abbrev", "llc_dom_fee"]

    def test_sos_filings_columns(self):
        cols = ["state_code", "filing_type", "fee_standard"]
        result = validate_column_names(cols, "sos_filings")
        assert result == ["state_code", "filing_type", "fee_standard"]
