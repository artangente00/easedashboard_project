"""Project management, task tracking, and ticket system models.

Covers:
  - Project / ProjectTask / TaskComment / TaskAttachment / TaskAuditLog
  - ProjectActivity / ProjectDocument
  - Ticket / TicketMessage / TicketAttachment / TicketEvent / TicketFeedItem
  - TicketSLA / TicketAssignmentRule / TicketTeamMember
  - TicketDocumentAnchor / TicketKnowledgeLink / TicketRelatedRecord
"""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    # Project / Task enums
    ProjectStatus,
    ProjectPriority,
    ProjectHealthStatus,
    ProjectRiskLevel,
    ProjectTypeInternal,
    ProjectTaskType,
    InternalTaskType,
    TaskStatus,
    TaskPriority,
    TaskCategory,
    ClientImpact,
    EstimatedEffort,
    WaitingOn,
    TaskAuditAction,
    # Ticket enums
    TicketStatus,
    TicketPriority,
    TicketEventType,
    FeedItemType,
    TicketTeamRole,
    AnchorType,
    MessageDirection,
    MessageSource,
)


# ============================================
# PROJECT / TASK MODELS  (cuid IDs, camelCase DB columns)
# ============================================


class Project(Base):
    """Top-level project container for client or internal work."""

    __tablename__ = "Project"
    __table_args__ = (
        Index("idx_projects_slug", "slug"),
        Index("idx_projects_status", "status"),
        Index("idx_projects_client_id", "clientId"),
        Index("idx_projects_owner_id", "projectOwnerId"),
        Index("idx_projects_archived", "archived"),
        Index("idx_projects_due_date", "dueDate"),
    )

    # PK
    id: Mapped[str] = mapped_column(String, primary_key=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Core
    name: Mapped[str] = mapped_column(String, nullable=False)
    slug: Mapped[str] = mapped_column(String, unique=True, nullable=False)

    project_details: Mapped[Optional[str]] = mapped_column("projectDetails", Text, nullable=True)
    project_notes: Mapped[Optional[str]] = mapped_column("projectNotes", Text, nullable=True)

    # Client link (FK to clients, column only)
    client_id: Mapped[Optional[str]] = mapped_column("clientId", String, nullable=True)
    client_name: Mapped[Optional[str]] = mapped_column("clientName", String, nullable=True)

    # Type / internal flag
    project_type: Mapped[ProjectTypeInternal] = mapped_column(
        "projectType",
        nullable=False,
        server_default=text("'OTHER'"),
    )
    is_internal: Mapped[bool] = mapped_column("isInternal", Boolean, server_default=text("false"))

    # Service order link
    service_order_id: Mapped[Optional[str]] = mapped_column("serviceOrderId", String, nullable=True)
    service_order_type: Mapped[Optional[str]] = mapped_column("serviceOrderType", String, nullable=True)
    service_order_name: Mapped[Optional[str]] = mapped_column("serviceOrderName", String, nullable=True)

    # Owner / members
    project_owner_id: Mapped[Optional[str]] = mapped_column("projectOwnerId", String, nullable=True)
    project_owner_name: Mapped[Optional[str]] = mapped_column("projectOwnerName", String, nullable=True)
    member_ids: Mapped[List[str]] = mapped_column(
        "memberIds", ARRAY(String), server_default=text("'{}'")
    )
    member_names: Mapped[List[str]] = mapped_column(
        "memberNames", ARRAY(String), server_default=text("'{}'")
    )

    # Status / priority / health
    status: Mapped[ProjectStatus] = mapped_column(
        nullable=False, server_default=text("'NOT_STARTED'")
    )
    priority: Mapped[ProjectPriority] = mapped_column(
        nullable=False, server_default=text("'MEDIUM'")
    )
    health_status: Mapped[ProjectHealthStatus] = mapped_column(
        "healthStatus", nullable=False, server_default=text("'UNKNOWN'")
    )

    # Dates
    start_date: Mapped[Optional[datetime]] = mapped_column("startDate", DateTime(timezone=True), nullable=True)
    due_date: Mapped[Optional[datetime]] = mapped_column("dueDate", DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column("completedAt", DateTime(timezone=True), nullable=True)

    # Progress
    progress_percent: Mapped[int] = mapped_column(
        "progressPercent", Integer, server_default=text("0")
    )
    last_progress_update_at: Mapped[Optional[datetime]] = mapped_column(
        "lastProgressUpdateAt", DateTime(timezone=True), nullable=True
    )

    # Risk
    risk_level: Mapped[Optional[ProjectRiskLevel]] = mapped_column(
        "riskLevel", nullable=True, server_default=text("'MEDIUM'")
    )
    risk_summary: Mapped[Optional[str]] = mapped_column("riskSummary", Text, nullable=True)

    # Audit trail
    created_by_id: Mapped[Optional[str]] = mapped_column("createdById", String, nullable=True)
    created_by_name: Mapped[Optional[str]] = mapped_column("createdByName", String, nullable=True)
    last_modified_by_id: Mapped[Optional[str]] = mapped_column("lastModifiedById", String, nullable=True)
    last_modified_by_name: Mapped[Optional[str]] = mapped_column("lastModifiedByName", String, nullable=True)

    # Misc
    linked_service_order_ids: Mapped[List[str]] = mapped_column(
        "linkedServiceOrderIds", ARRAY(String), server_default=text("'{}'")
    )
    tags: Mapped[List[str]] = mapped_column(ARRAY(String), server_default=text("'{}'"))
    archived: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))

    # --- Relationships ---
    tasks: Mapped[List["ProjectTask"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", passive_deletes=True
    )
    activities: Mapped[List["ProjectActivity"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", passive_deletes=True
    )
    documents: Mapped[List["ProjectDocument"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", passive_deletes=True
    )


class ProjectTask(Base):
    """Individual task within a project (supports nesting via parent_task_id)."""

    __tablename__ = "ProjectTask"
    __table_args__ = (
        Index("idx_project_tasks_project_id", "projectId"),
        Index("idx_project_tasks_archived", "archived"),
        Index("idx_project_tasks_status", "status"),
        Index("idx_project_tasks_assignee", "assigneeId"),
        Index("idx_project_tasks_due_date", "dueDate"),
        Index("idx_project_tasks_priority", "priority"),
        Index("idx_project_tasks_client_id", "clientId"),
        Index("idx_project_tasks_is_internal", "isInternal"),
        Index("idx_project_tasks_category", "category"),
        Index("idx_project_tasks_reviewer", "reviewerId"),
        Index("idx_project_tasks_parent_id", "parentTaskId"),
        Index("idx_project_tasks_phase", "phase"),
        Index("idx_project_tasks_created_by", "createdById"),
    )

    # PK
    id: Mapped[str] = mapped_column(String, primary_key=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Context — project link
    project_id: Mapped[Optional[str]] = mapped_column(
        "projectId", String, ForeignKey("Project.id", ondelete="CASCADE"), nullable=True
    )

    # Context — client / service order (FK columns only, no relationship on this side)
    client_id: Mapped[Optional[str]] = mapped_column("clientId", String, nullable=True)
    client_name: Mapped[Optional[str]] = mapped_column("clientName", String, nullable=True)
    service_order_id: Mapped[Optional[str]] = mapped_column("serviceOrderId", String, nullable=True)
    service_order_name: Mapped[Optional[str]] = mapped_column("serviceOrderName", String, nullable=True)

    # Internal flag
    is_internal: Mapped[bool] = mapped_column("isInternal", Boolean, server_default=text("false"))
    internal_task_type: Mapped[Optional[InternalTaskType]] = mapped_column(
        "internalTaskType", nullable=True
    )

    # Core task fields
    name: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[ProjectTaskType] = mapped_column(
        nullable=False, server_default=text("'TASK'")
    )
    status: Mapped[TaskStatus] = mapped_column(
        nullable=False, server_default=text("'NOT_STARTED'")
    )
    priority: Mapped[TaskPriority] = mapped_column(
        nullable=False, server_default=text("'MEDIUM'")
    )
    is_blocked: Mapped[bool] = mapped_column("isBlocked", Boolean, server_default=text("false"))
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    due_date: Mapped[Optional[datetime]] = mapped_column("dueDate", DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column("completedAt", DateTime(timezone=True), nullable=True)
    assignee_id: Mapped[Optional[str]] = mapped_column("assigneeId", String, nullable=True)
    assignee_name: Mapped[Optional[str]] = mapped_column("assigneeName", String, nullable=True)
    reminder_at: Mapped[Optional[datetime]] = mapped_column("reminderAt", DateTime(timezone=True), nullable=True)

    # Workflow fields
    requested_by: Mapped[Optional[str]] = mapped_column("requestedBy", String, nullable=True)
    category: Mapped[Optional[TaskCategory]] = mapped_column(nullable=True)
    tags: Mapped[List[str]] = mapped_column(ARRAY(String), server_default=text("'{}'"))
    client_impact: Mapped[Optional[ClientImpact]] = mapped_column("clientImpact", nullable=True)
    estimated_effort: Mapped[Optional[EstimatedEffort]] = mapped_column("estimatedEffort", nullable=True)
    requires_review: Mapped[bool] = mapped_column("requiresReview", Boolean, server_default=text("false"))
    reviewer_id: Mapped[Optional[str]] = mapped_column("reviewerId", String, nullable=True)
    reviewer_name: Mapped[Optional[str]] = mapped_column("reviewerName", String, nullable=True)
    waiting_on: Mapped[WaitingOn] = mapped_column(
        "waitingOn", nullable=False, server_default=text("'NONE'")
    )
    waiting_since: Mapped[Optional[datetime]] = mapped_column("waitingSince", DateTime(timezone=True), nullable=True)
    next_step: Mapped[Optional[str]] = mapped_column("nextStep", Text, nullable=True)
    outcome: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    resolution_link: Mapped[Optional[str]] = mapped_column("resolutionLink", String, nullable=True)

    # Task nesting (self-referential)
    parent_task_id: Mapped[Optional[str]] = mapped_column(
        "parentTaskId",
        String,
        ForeignKey("ProjectTask.id", ondelete="CASCADE"),
        nullable=True,
    )
    order: Mapped[int] = mapped_column(Integer, server_default=text("0"))
    phase: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Soft delete
    archived: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))

    # Creator tracking
    created_by_id: Mapped[Optional[str]] = mapped_column("createdById", String, nullable=True)
    created_by_name: Mapped[Optional[str]] = mapped_column("createdByName", String, nullable=True)

    # --- Relationships ---
    project: Mapped[Optional["Project"]] = relationship(back_populates="tasks")

    parent: Mapped[Optional["ProjectTask"]] = relationship(
        back_populates="subtasks",
        remote_side="ProjectTask.id",
        foreign_keys=[parent_task_id],
    )
    subtasks: Mapped[List["ProjectTask"]] = relationship(
        back_populates="parent",
        foreign_keys=[parent_task_id],
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    comments: Mapped[List["TaskComment"]] = relationship(
        back_populates="task", cascade="all, delete-orphan", passive_deletes=True
    )
    attachments: Mapped[List["TaskAttachment"]] = relationship(
        back_populates="task", cascade="all, delete-orphan", passive_deletes=True
    )
    audit_logs: Mapped[List["TaskAuditLog"]] = relationship(
        back_populates="task", cascade="all, delete-orphan", passive_deletes=True
    )


class TaskComment(Base):
    """Comment on a ProjectTask."""

    __tablename__ = "TaskComment"
    __table_args__ = (
        Index("idx_task_comments_task_id", "taskId"),
        Index("idx_task_comments_created_at", "createdAt"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    task_id: Mapped[str] = mapped_column(
        "taskId", String, ForeignKey("ProjectTask.id", ondelete="CASCADE"), nullable=False
    )

    author_id: Mapped[Optional[str]] = mapped_column("authorId", String, nullable=True)
    author_name: Mapped[str] = mapped_column("authorName", String, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    # --- Relationships ---
    task: Mapped["ProjectTask"] = relationship(back_populates="comments")


class TaskAttachment(Base):
    """File attached to a ProjectTask."""

    __tablename__ = "TaskAttachment"
    __table_args__ = (
        Index("idx_task_attachments_task_id", "taskId"),
        Index("idx_task_attachments_created_at", "createdAt"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=func.now()
    )

    task_id: Mapped[str] = mapped_column(
        "taskId", String, ForeignKey("ProjectTask.id", ondelete="CASCADE"), nullable=False
    )

    file_name: Mapped[str] = mapped_column("fileName", String, nullable=False)
    file_url: Mapped[str] = mapped_column("fileUrl", String, nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column("fileSize", Integer, nullable=True)
    mime_type: Mapped[Optional[str]] = mapped_column("mimeType", String, nullable=True)
    uploaded_by_id: Mapped[Optional[str]] = mapped_column("uploadedById", String, nullable=True)
    uploaded_by_name: Mapped[str] = mapped_column("uploadedByName", String, nullable=False)

    # --- Relationships ---
    task: Mapped["ProjectTask"] = relationship(back_populates="attachments")


class TaskAuditLog(Base):
    """Audit trail entry for changes to a ProjectTask."""

    __tablename__ = "TaskAuditLog"
    __table_args__ = (
        Index("idx_task_audit_logs_task_id", "taskId"),
        Index("idx_task_audit_logs_created_at", "createdAt"),
        Index("idx_task_audit_logs_action", "action"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=func.now()
    )

    task_id: Mapped[str] = mapped_column(
        "taskId", String, ForeignKey("ProjectTask.id", ondelete="CASCADE"), nullable=False
    )

    action: Mapped[TaskAuditAction] = mapped_column(nullable=False)
    field_name: Mapped[Optional[str]] = mapped_column("fieldName", String, nullable=True)
    old_value: Mapped[Optional[str]] = mapped_column("oldValue", Text, nullable=True)
    new_value: Mapped[Optional[str]] = mapped_column("newValue", Text, nullable=True)
    actor_id: Mapped[Optional[str]] = mapped_column("actorId", String, nullable=True)
    actor_name: Mapped[str] = mapped_column("actorName", String, nullable=False)

    # Additional context
    comment_id: Mapped[Optional[str]] = mapped_column("commentId", String, nullable=True)
    attachment_id: Mapped[Optional[str]] = mapped_column("attachmentId", String, nullable=True)

    # --- Relationships ---
    task: Mapped["ProjectTask"] = relationship(back_populates="audit_logs")


class ProjectActivity(Base):
    """Activity feed entry for a Project."""

    __tablename__ = "ProjectActivity"
    __table_args__ = (
        Index("idx_project_activities_project_id", "projectId"),
        Index("idx_project_activities_created_at", "createdAt"),
        Index("idx_project_activities_type", "type"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=func.now()
    )

    project_id: Mapped[str] = mapped_column(
        "projectId", String, ForeignKey("Project.id", ondelete="CASCADE"), nullable=False
    )

    actor_id: Mapped[Optional[str]] = mapped_column("actorId", String, nullable=True)
    actor_name: Mapped[Optional[str]] = mapped_column("actorName", String, nullable=True)

    type: Mapped[str] = mapped_column(String, nullable=False)
    summary: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    mentions: Mapped[List[str]] = mapped_column(
        ARRAY(String), server_default=text("'{}'")
    )

    # --- Relationships ---
    project: Mapped["Project"] = relationship(back_populates="activities")


class ProjectDocument(Base):
    """Document/file uploaded to a Project."""

    __tablename__ = "ProjectDocument"
    __table_args__ = (
        Index("idx_project_documents_project_id", "projectId"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=func.now()
    )

    project_id: Mapped[str] = mapped_column(
        "projectId", String, ForeignKey("Project.id", ondelete="CASCADE"), nullable=False
    )

    uploaded_by_id: Mapped[Optional[str]] = mapped_column("uploadedById", String, nullable=True)
    uploaded_by: Mapped[Optional[str]] = mapped_column("uploadedBy", String, nullable=True)

    file_name: Mapped[str] = mapped_column("fileName", String, nullable=False)
    file_url: Mapped[str] = mapped_column("fileUrl", String, nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column("fileType", String, nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column("fileSizeBytes", Integer, nullable=True)

    # --- Relationships ---
    project: Mapped["Project"] = relationship(back_populates="documents")


# ============================================
# TICKET SYSTEM MODELS  (UUID IDs, snake_case DB columns)
# ============================================


class Ticket(Base):
    """Client support ticket."""

    __tablename__ = "tickets"
    __table_args__ = (
        Index("idx_tickets_client_id", "client_id"),
        Index("idx_tickets_status", "status"),
        Index("idx_tickets_category", "category"),
        Index("idx_tickets_priority", "priority"),
        Index("idx_tickets_owner_user_id", "owner_user_id"),
        Index("idx_tickets_related", "related_type", "related_id"),
        Index("idx_tickets_last_activity", "last_activity_at"),
        Index("idx_tickets_created_at", "created_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    client_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    contact_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    subject: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[TicketStatus] = mapped_column(nullable=False, server_default=text("'NEW'"))
    priority: Mapped[TicketPriority] = mapped_column(nullable=False, server_default=text("'NORMAL'"))
    category: Mapped[str] = mapped_column(String, nullable=False)
    owner_user_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    first_response_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_activity_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    related_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    related_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # --- Relationships (ticket-side only; FK to clients/public_users column-only) ---
    messages: Mapped[List["TicketMessage"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )
    attachments: Mapped[List["TicketAttachment"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )
    events: Mapped[List["TicketEvent"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )
    feed_items: Mapped[List["TicketFeedItem"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )
    sla: Mapped[Optional["TicketSLA"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True, uselist=False
    )
    team_members: Mapped[List["TicketTeamMember"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )
    document_anchors: Mapped[List["TicketDocumentAnchor"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )
    knowledge_links: Mapped[List["TicketKnowledgeLink"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )
    related_records: Mapped[List["TicketRelatedRecord"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan", passive_deletes=True
    )


class TicketMessage(Base):
    """Message within a ticket conversation (inbound, outbound, or internal note)."""

    __tablename__ = "ticket_messages"
    __table_args__ = (
        Index("idx_ticket_messages_ticket_id", "ticket_id"),
        Index("idx_ticket_messages_email_message_id", "email_message_id"),
        Index("idx_ticket_messages_email_in_reply_to", "email_in_reply_to"),
        Index("idx_ticket_messages_created_at", "created_at"),
        Index("idx_ticket_messages_is_client_visible", "is_client_visible"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    direction: Mapped[MessageDirection] = mapped_column(nullable=False)
    source: Mapped[MessageSource] = mapped_column(nullable=False)
    author_user_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    author_contact_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    body_text: Mapped[str] = mapped_column(Text, nullable=False)
    body_html: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_client_visible: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    email_message_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email_in_reply_to: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email_references: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email_raw_headers: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    email_parsed_from: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email_parsed_to: Mapped[List[str]] = mapped_column(ARRAY(String), server_default=text("'{}'"))
    email_parsed_cc: Mapped[List[str]] = mapped_column(ARRAY(String), server_default=text("'{}'"))
    email_parsed_bcc: Mapped[List[str]] = mapped_column(ARRAY(String), server_default=text("'{}'"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="messages")
    attachments: Mapped[List["TicketAttachment"]] = relationship(
        back_populates="message",
        cascade="all, delete-orphan",
        passive_deletes=True,
        foreign_keys="TicketAttachment.message_id",
    )


class TicketAttachment(Base):
    """File attached to a ticket or a specific ticket message."""

    __tablename__ = "ticket_attachments"
    __table_args__ = (
        Index("idx_ticket_attachments_ticket_id", "ticket_id"),
        Index("idx_ticket_attachments_message_id", "message_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    message_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("ticket_messages.id", ondelete="CASCADE"),
        nullable=True,
    )
    storage_path: Mapped[str] = mapped_column(String, nullable=False)
    filename: Mapped[str] = mapped_column(String, nullable=False)
    mime_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    size_bytes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="attachments")
    message: Mapped[Optional["TicketMessage"]] = relationship(
        back_populates="attachments", foreign_keys=[message_id]
    )


class TicketEvent(Base):
    """Discrete event in a ticket's lifecycle (status change, assignment, SLA breach, etc.)."""

    __tablename__ = "ticket_events"
    __table_args__ = (
        Index("idx_ticket_events_ticket_id", "ticket_id"),
        Index("idx_ticket_events_event_type", "event_type"),
        Index("idx_ticket_events_created_at", "created_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    event_type: Mapped[TicketEventType] = mapped_column(nullable=False)
    event_metadata: Mapped[Optional[dict]] = mapped_column("metadata", JSONB, nullable=True)
    created_by_user_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="events")


class TicketFeedItem(Base):
    """Human-readable activity feed entry for a ticket."""

    __tablename__ = "ticket_feed_items"
    __table_args__ = (
        Index("idx_ticket_feed_ticket_id", "ticket_id"),
        Index("idx_ticket_feed_created_at", "created_at"),
        Index("idx_ticket_feed_type", "type"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    type: Mapped[FeedItemType] = mapped_column(nullable=False)
    actor_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    actor_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    content: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    feed_metadata: Mapped[Optional[dict]] = mapped_column("metadata", JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="feed_items")


class TicketSLA(Base):
    """SLA tracking for a single ticket (one-to-one with tickets)."""

    __tablename__ = "ticket_sla"
    __table_args__ = (
        Index("idx_ticket_sla_breached", "is_breached"),
        Index("idx_ticket_sla_category_priority", "category", "priority"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    category: Mapped[str] = mapped_column(String, nullable=False)
    priority: Mapped[TicketPriority] = mapped_column(nullable=False)

    # Targets (minutes)
    first_response_target: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    resolution_target: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Actuals
    first_response_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    first_response_elapsed: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    resolution_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    resolution_elapsed: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Breach
    is_breached: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    breached_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    escalation_level: Mapped[int] = mapped_column(Integer, server_default=text("0"))

    # Policy
    sla_policy_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    sla_policy_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    first_response_deadline: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    resolution_deadline: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    time_remaining_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="sla")


class TicketAssignmentRule(Base):
    """Auto-assignment rule for routing new tickets."""

    __tablename__ = "ticket_assignment_rules"
    __table_args__ = (
        Index("idx_assignment_rules_category", "category"),
        Index("idx_assignment_rules_active", "is_active"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    priority: Mapped[Optional[TicketPriority]] = mapped_column(nullable=True)
    conditions: Mapped[dict] = mapped_column(JSONB, nullable=False)
    assign_to_user_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    assign_to_queue: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    order: Mapped[int] = mapped_column(Integer, server_default=text("0"))


class TicketTeamMember(Base):
    """Membership of a user in a ticket's team (owner, contributor, watcher)."""

    __tablename__ = "ticket_team_members"
    __table_args__ = (
        UniqueConstraint("ticket_id", "user_id", name="ticket_team_members_unique"),
        Index("idx_ticket_team_ticket_id", "ticket_id"),
        Index("idx_ticket_team_user_id", "user_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    role: Mapped[TicketTeamRole] = mapped_column(nullable=False)
    added_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="team_members")


class TicketDocumentAnchor(Base):
    """Link between a ticket and a document in another table."""

    __tablename__ = "ticket_document_anchors"
    __table_args__ = (
        Index("idx_ticket_anchors_ticket_id", "ticket_id"),
        Index("idx_ticket_anchors_document", "document_id", "document_table"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    document_type: Mapped[str] = mapped_column(String, nullable=False)
    document_id: Mapped[str] = mapped_column(String, nullable=False)
    document_table: Mapped[str] = mapped_column(String, nullable=False)
    anchor_type: Mapped[AnchorType] = mapped_column(nullable=False)
    relationship_: Mapped[Optional[str]] = mapped_column("relationship", String, nullable=True)

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="document_anchors")


class TicketKnowledgeLink(Base):
    """Link between a ticket and a knowledge-base article."""

    __tablename__ = "ticket_knowledge_links"
    __table_args__ = (
        Index("idx_ticket_knowledge_ticket_id", "ticket_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    knowledge_id: Mapped[str] = mapped_column(String, nullable=False)
    relevance_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    suggested_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="knowledge_links")


class TicketRelatedRecord(Base):
    """Cross-reference between a ticket and another domain record."""

    __tablename__ = "ticket_related_records"
    __table_args__ = (
        UniqueConstraint(
            "ticket_id", "related_type", "related_id", name="ticket_related_records_unique"
        ),
        Index("idx_ticket_related_records_ticket", "ticket_id"),
        Index("idx_ticket_related_records_related", "related_type", "related_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    ticket_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    related_type: Mapped[str] = mapped_column(String, nullable=False)
    related_id: Mapped[str] = mapped_column(String, nullable=False)
    related_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    relationship_type: Mapped[str] = mapped_column(
        String, nullable=False, server_default=text("'related'")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # --- Relationships ---
    ticket: Mapped["Ticket"] = relationship(back_populates="related_records")


__all__ = [
    # Project / Task models
    "Project",
    "ProjectTask",
    "TaskComment",
    "TaskAttachment",
    "TaskAuditLog",
    "ProjectActivity",
    "ProjectDocument",
    # Ticket models
    "Ticket",
    "TicketMessage",
    "TicketAttachment",
    "TicketEvent",
    "TicketFeedItem",
    "TicketSLA",
    "TicketAssignmentRule",
    "TicketTeamMember",
    "TicketDocumentAnchor",
    "TicketKnowledgeLink",
    "TicketRelatedRecord",
]
