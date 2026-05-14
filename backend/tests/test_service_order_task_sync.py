"""ERA-403: Tests for service order ↔ task sync service.

Covers task creation, bidirectional status sync, loop prevention,
priority mapping, config flag, and link/unlink operations.
"""
from __future__ import annotations

import pytest
from datetime import date
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from app.services.service_order_task_sync import (
    ORDER_STATUS_TO_TASK,
    TASK_STATUS_TO_ORDER,
    ORDER_PRIORITY_TO_TASK,
    FILING_TYPE_LABELS,
    TASK_CREATION_TRIGGERS,
    create_task_for_order,
    sync_order_status_to_task,
    sync_task_status_to_order,
    link_task_to_order,
    unlink_task_from_order,
    get_setting_auto_create,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_order(**overrides):
    """Build a minimal service order dict."""
    defaults = {
        "id": str(uuid4()),
        "client_id": str(uuid4()),
        "filing_type": "amendment",
        "jurisdiction_code": "NY",
        "jurisdiction_name": "New York",
        "speed_tier": "standard",
        "status": "assigned",
        "priority": "normal",
        "due_date": date(2026, 4, 15),
        "assigned_to": str(uuid4()),
        "task_id": None,
    }
    defaults.update(overrides)
    return defaults


def _mock_db_execute(*results):
    """Create a mock db that returns successive results for each execute call."""
    db = AsyncMock()
    side_effects = []
    for result_data in results:
        mock_result = MagicMock()
        if result_data is None:
            mock_result.first.return_value = None
            mock_result.mappings.return_value.first.return_value = None
        elif isinstance(result_data, dict):
            row = MagicMock()
            row._mapping = result_data
            row.__getitem__ = lambda self, i, d=result_data: list(d.values())[i]
            mock_result.first.return_value = row
        elif isinstance(result_data, tuple):
            row = MagicMock()
            row.__getitem__ = lambda self, i, t=result_data: t[i]
            mock_result.first.return_value = row
        else:
            mock_result.first.return_value = result_data
        side_effects.append(mock_result)

    db.execute = AsyncMock(side_effect=side_effects)
    db.commit = AsyncMock()
    return db


# ---------------------------------------------------------------------------
# Status mapping tests
# ---------------------------------------------------------------------------


class TestStatusMappings:
    def test_order_status_to_task_completeness(self):
        """All queue statuses should map to task statuses."""
        queue_statuses = {"assigned", "in_progress", "submitted_to_state", "completed", "on_hold"}
        for s in queue_statuses:
            assert s in ORDER_STATUS_TO_TASK, f"Missing mapping for order status: {s}"

    def test_task_status_to_order_completeness(self):
        """Key task statuses should map back to order statuses."""
        for s in ("in_progress", "completed", "blocked"):
            assert s in TASK_STATUS_TO_ORDER, f"Missing mapping for task status: {s}"

    def test_priority_mapping(self):
        assert ORDER_PRIORITY_TO_TASK["urgent"] == "high"
        assert ORDER_PRIORITY_TO_TASK["high"] == "high"
        assert ORDER_PRIORITY_TO_TASK["normal"] == "medium"

    def test_filing_type_labels_complete(self):
        from app.api.v1.endpoints.service_orders import VALID_FILING_TYPES
        for ft in VALID_FILING_TYPES:
            assert ft in FILING_TYPE_LABELS, f"Missing label for filing type: {ft}"


class TestTaskCreationTriggers:
    def test_triggers_include_assigned(self):
        assert "assigned" in TASK_CREATION_TRIGGERS

    def test_triggers_include_ready_to_file(self):
        assert "ready_to_file" in TASK_CREATION_TRIGGERS


# ---------------------------------------------------------------------------
# Config flag tests
# ---------------------------------------------------------------------------


class TestSettingAutoCreate:
    @pytest.mark.asyncio
    async def test_default_true_when_no_setting(self):
        db = _mock_db_execute(None)
        result = await get_setting_auto_create(db)
        assert result is True

    @pytest.mark.asyncio
    async def test_true_when_setting_true(self):
        db = _mock_db_execute(("true",))
        result = await get_setting_auto_create(db)
        assert result is True

    @pytest.mark.asyncio
    async def test_false_when_setting_false(self):
        db = _mock_db_execute(("false",))
        result = await get_setting_auto_create(db)
        assert result is False


# ---------------------------------------------------------------------------
# Task creation tests
# ---------------------------------------------------------------------------


class TestCreateTaskForOrder:
    @pytest.mark.asyncio
    async def test_skip_if_already_linked(self):
        order = _make_order(task_id=str(uuid4()))
        db = AsyncMock()
        result = await create_task_for_order(db, order)
        assert result is None
        db.execute.assert_not_called()

    @pytest.mark.asyncio
    async def test_skip_if_disabled(self):
        order = _make_order()
        # Setting query returns "false"
        db = _mock_db_execute(("false",))
        result = await create_task_for_order(db, order)
        assert result is None

    @pytest.mark.asyncio
    async def test_creates_task_with_correct_title(self):
        order = _make_order()
        task_id = str(uuid4())
        task_row = {
            "id": task_id,
            "client_id": order["client_id"],
            "title": "Amendment — New York for Acme Corp",
            "description": f"Service order #{order['id']}. Amendment filing. Speed: standard. Due: 2026-04-15.",
            "status": "open",
            "priority": "medium",
            "due_date": date(2026, 4, 15),
            "assigned_to_id": order["assigned_to"],
            "service_order_id": order["id"],
            "created_at": "2026-03-21",
            "updated_at": "2026-03-21",
        }

        # Calls: 1) setting check, 2) client name lookup, 3) INSERT task, 4) UPDATE order
        db = _mock_db_execute(
            None,                       # setting → default true
            ("Acme Corp",),             # client name
            task_row,                   # INSERT RETURNING
            None,                       # UPDATE order
        )

        result = await create_task_for_order(db, order)
        assert result is not None
        assert result["id"] == task_id

        # Verify INSERT was called
        calls = db.execute.call_args_list
        insert_call = calls[2]
        sql = str(insert_call[0][0])
        assert "INSERT INTO tasks" in sql

        # Verify UPDATE on service_orders was called
        update_call = calls[3]
        sql = str(update_call[0][0])
        assert "UPDATE service_orders" in sql

    @pytest.mark.asyncio
    async def test_uses_provided_client_name(self):
        order = _make_order()
        task_id = str(uuid4())
        task_row = {
            "id": task_id,
            "client_id": order["client_id"],
            "title": "ignored",
            "description": "ignored",
            "status": "open",
            "priority": "medium",
            "due_date": None,
            "assigned_to_id": None,
            "service_order_id": order["id"],
            "created_at": "2026-03-21",
            "updated_at": "2026-03-21",
        }

        # Calls: 1) setting, 2) INSERT (no client lookup needed), 3) UPDATE
        db = _mock_db_execute(None, task_row, None)

        result = await create_task_for_order(db, order, client_name="Test Co")
        assert result is not None
        # Should not have done 4 calls (no client lookup)
        assert db.execute.call_count == 3

    @pytest.mark.asyncio
    async def test_priority_mapping_urgent(self):
        order = _make_order(priority="urgent")
        task_id = str(uuid4())
        task_row = {
            "id": task_id,
            "client_id": order["client_id"],
            "title": "t",
            "description": "d",
            "status": "open",
            "priority": "high",
            "due_date": None,
            "assigned_to_id": None,
            "service_order_id": order["id"],
            "created_at": "2026-03-21",
            "updated_at": "2026-03-21",
        }
        db = _mock_db_execute(None, ("Client",), task_row, None)
        result = await create_task_for_order(db, order)
        assert result is not None

        # Check the params passed to INSERT
        insert_call = db.execute.call_args_list[2]
        params = insert_call[0][1]
        assert params["priority"] == "high"


# ---------------------------------------------------------------------------
# Bidirectional sync tests
# ---------------------------------------------------------------------------


class TestSyncOrderStatusToTask:
    @pytest.mark.asyncio
    async def test_skips_when_from_task_sync(self):
        db = AsyncMock()
        await sync_order_status_to_task(db, "order-1", "assigned", _from_task_sync=True)
        db.execute.assert_not_called()

    @pytest.mark.asyncio
    async def test_skips_unmapped_status(self):
        db = AsyncMock()
        await sync_order_status_to_task(db, "order-1", "pending_invoice")
        db.execute.assert_not_called()

    @pytest.mark.asyncio
    async def test_skips_when_no_linked_task(self):
        db = _mock_db_execute(None)
        await sync_order_status_to_task(db, "order-1", "in_progress")
        assert db.execute.call_count == 1  # Only the SELECT

    @pytest.mark.asyncio
    async def test_skips_when_task_already_same_status(self):
        task_id = str(uuid4())
        db = _mock_db_execute((task_id, "in_progress"))
        await sync_order_status_to_task(db, "order-1", "in_progress")
        assert db.execute.call_count == 1  # No UPDATE

    @pytest.mark.asyncio
    async def test_skips_completed_task(self):
        task_id = str(uuid4())
        db = _mock_db_execute((task_id, "completed"))
        await sync_order_status_to_task(db, "order-1", "in_progress")
        assert db.execute.call_count == 1

    @pytest.mark.asyncio
    async def test_updates_task_status(self):
        task_id = str(uuid4())
        db = _mock_db_execute((task_id, "open"), None)
        await sync_order_status_to_task(db, "order-1", "in_progress")
        assert db.execute.call_count == 2
        update_call = db.execute.call_args_list[1]
        sql = str(update_call[0][0])
        assert "UPDATE tasks" in sql

    @pytest.mark.asyncio
    async def test_completed_sets_completed_at(self):
        task_id = str(uuid4())
        db = _mock_db_execute((task_id, "in_progress"), None)
        await sync_order_status_to_task(db, "order-1", "completed")
        update_call = db.execute.call_args_list[1]
        sql = str(update_call[0][0])
        assert "completed_at" in sql


class TestSyncTaskStatusToOrder:
    @pytest.mark.asyncio
    async def test_skips_unmapped_status(self):
        db = AsyncMock()
        result = await sync_task_status_to_order(db, "task-1", "open")
        assert result is None
        db.execute.assert_not_called()

    @pytest.mark.asyncio
    async def test_skips_when_no_service_order_linked(self):
        db = _mock_db_execute((None,))
        result = await sync_task_status_to_order(db, "task-1", "in_progress")
        assert result is None

    @pytest.mark.asyncio
    async def test_skips_completed_order(self):
        order_id = str(uuid4())
        db = _mock_db_execute(
            (order_id,),       # task's service_order_id
            ("completed",),    # order's current status
        )
        result = await sync_task_status_to_order(db, "task-1", "in_progress")
        assert result is None

    @pytest.mark.asyncio
    async def test_skips_invalid_transition(self):
        order_id = str(uuid4())
        db = _mock_db_execute(
            (order_id,),              # task's service_order_id
            ("pending_invoice",),     # order status — can't go to in_progress
        )
        result = await sync_task_status_to_order(db, "task-1", "in_progress")
        assert result is None

    @pytest.mark.asyncio
    async def test_updates_order_on_valid_transition(self):
        order_id = str(uuid4())
        db = _mock_db_execute(
            (order_id,),        # task's service_order_id
            ("assigned",),      # order status — can go to in_progress
            None,               # UPDATE result
        )
        result = await sync_task_status_to_order(db, "task-1", "in_progress")
        assert result == "in_progress"
        update_call = db.execute.call_args_list[2]
        sql = str(update_call[0][0])
        assert "UPDATE service_orders" in sql

    @pytest.mark.asyncio
    async def test_completed_task_completes_order(self):
        order_id = str(uuid4())
        db = _mock_db_execute(
            (order_id,),                    # task's service_order_id
            ("submitted_to_state",),        # can go to completed
            None,                           # UPDATE
        )
        result = await sync_task_status_to_order(db, "task-1", "completed")
        assert result == "completed"
        update_call = db.execute.call_args_list[2]
        sql = str(update_call[0][0])
        assert "completed_at" in sql


# ---------------------------------------------------------------------------
# Link / unlink tests
# ---------------------------------------------------------------------------


class TestLinkUnlink:
    @pytest.mark.asyncio
    async def test_link_updates_both_tables(self):
        db = _mock_db_execute(None, None)
        db.commit = AsyncMock()
        await link_task_to_order(db, "order-1", "task-1")
        assert db.execute.call_count == 2
        db.commit.assert_called_once()

    @pytest.mark.asyncio
    async def test_unlink_clears_both_tables(self):
        db = _mock_db_execute(None, None)
        db.commit = AsyncMock()
        await unlink_task_from_order(db, "order-1")
        assert db.execute.call_count == 2
        db.commit.assert_called_once()
