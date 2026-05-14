"""Licensing domain models: company license orders, MLO licensing orders, and related tables."""

from datetime import date, datetime
from typing import TYPE_CHECKING, Optional
from uuid import UUID

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    ComponentStatus,
    LicenseOrderOverallStatus,
    MloOrderOverallStatus,
)

if TYPE_CHECKING:
    pass


# ============================================
# COMPANY LICENSE ORDERS
# ============================================


class CompanyLicenseOrder(Base):
    """Tracks company-level license orders (new state licenses, renewals, etc.)."""

    __tablename__ = "company_license_orders"
    __table_args__ = (
        UniqueConstraint(
            "client_id",
            "state",
            "license_name",
            name="company_license_orders_client_state_license_unique",
        ),
        Index("idx_company_license_orders_client_id", "client_id"),
        Index("idx_company_license_orders_overall_status", "overall_status"),
        Index("idx_company_license_orders_owner_id", "ease_owner_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    state: Mapped[str] = mapped_column(String, nullable=False)
    license_name: Mapped[str] = mapped_column(String, nullable=False)
    license_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    overall_status: Mapped[LicenseOrderOverallStatus] = mapped_column(
        default=LicenseOrderOverallStatus.NOT_STARTED,
        server_default="Not_Started",
        nullable=False,
    )
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    ease_owner_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    deleted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    completion_pct: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)

    # Component statuses
    mortgage_license: Mapped[Optional[ComponentStatus]] = mapped_column(nullable=True)
    nmls_acn: Mapped[Optional[ComponentStatus]] = mapped_column(nullable=True)
    sos_name_change: Mapped[Optional[ComponentStatus]] = mapped_column(nullable=True)
    non_del_activity: Mapped[Optional[ComponentStatus]] = mapped_column(nullable=True)
    qualified_individual: Mapped[Optional[ComponentStatus]] = mapped_column(nullable=True)
    foreign_entity: Mapped[Optional[ComponentStatus]] = mapped_column(nullable=True)
    surety_bond: Mapped[Optional[ComponentStatus]] = mapped_column(nullable=True)

    # Free-form
    internal_notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    client_notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    raw_data: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)

    # Relationships — same file
    activities: Mapped[list["CompanyLicenseOrderActivity"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    documents: Mapped[list["CompanyLicenseOrderDocument"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    checklist_items: Mapped[list["CompanyLicenseOrderChecklistItem"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class CompanyLicenseOrderActivity(Base):
    """Activity log entries for company license orders."""

    __tablename__ = "company_license_order_activities"
    __table_args__ = (
        Index("idx_company_license_order_activities_order_id", "order_id"),
        Index("idx_company_license_order_activities_timestamp", "timestamp"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("company_license_orders.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    timestamp: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    event_type: Mapped[str] = mapped_column(String, nullable=False)
    message: Mapped[str] = mapped_column(String, nullable=False)

    # Relationships
    order: Mapped["CompanyLicenseOrder"] = relationship(back_populates="activities")


class CompanyLicenseOrderDocument(Base):
    """Documents attached to company license orders."""

    __tablename__ = "company_license_order_documents"
    __table_args__ = (
        Index("idx_company_license_order_documents_order_id", "order_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("company_license_orders.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    url: Mapped[str] = mapped_column(String, nullable=False)
    uploaded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )

    # Relationships
    order: Mapped["CompanyLicenseOrder"] = relationship(back_populates="documents")


class CompanyLicenseOrderChecklistItem(Base):
    """Checklist items for company license orders."""

    __tablename__ = "company_license_order_checklist_items"
    __table_args__ = (
        Index("idx_company_license_order_checklist_items_order_id", "order_id"),
        Index("idx_company_license_order_checklist_items_completed", "completed"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("company_license_orders.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    completed: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    completed_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    item_order: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        onupdate=text("now()"),
        nullable=False,
    )

    # Relationships
    order: Mapped["CompanyLicenseOrder"] = relationship(back_populates="checklist_items")


# ============================================
# MLO STATE LICENSES
# ============================================


class MloStateLicense(Base):
    """Individual MLO state license records linked to a person."""

    __tablename__ = "mlo_state_licenses"
    __table_args__ = (
        UniqueConstraint(
            "person_id",
            "state_code",
            name="mlo_state_licenses_person_state_unique",
        ),
        Index("idx_mlo_state_licenses_person_id", "person_id"),
        Index("idx_mlo_state_licenses_client_id", "client_id"),
        Index("idx_mlo_state_licenses_state_code", "state_code"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    person_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        nullable=False,
    )
    state_code: Mapped[str] = mapped_column(String, nullable=False)
    license_type: Mapped[str] = mapped_column(
        String, default="MLO State License", server_default="MLO State License", nullable=False,
    )
    status: Mapped[str] = mapped_column(String, nullable=False)
    effective_on: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    expires_on: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    nmls_license_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )


# ============================================
# MLO LICENSING ORDERS
# ============================================


class MloLicensingOrder(Base):
    """MLO licensing order tracking (new state licenses, transfers, etc.)."""

    __tablename__ = "mlo_licensing_orders"
    __table_args__ = (
        Index("idx_mlo_licensing_orders_client_id", "client_id"),
        Index("idx_mlo_licensing_orders_overall_status", "overall_status"),
        Index("idx_mlo_licensing_orders_is_closed", "is_closed"),
        Index("idx_mlo_licensing_orders_owner_id", "ease_owner_id"),
        Index("idx_mlo_licensing_orders_linked_person_id", "linked_person_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    state_code: Mapped[str] = mapped_column(String, nullable=False)
    state_name: Mapped[str] = mapped_column(String, nullable=False)
    order_type: Mapped[str] = mapped_column(String, nullable=False)
    overall_status: Mapped[MloOrderOverallStatus] = mapped_column(
        default=MloOrderOverallStatus.NEW,
        server_default="New",
        nullable=False,
    )
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    ease_owner_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    completion_pct: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    is_closed: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)

    # LO data
    loan_officer_name: Mapped[str] = mapped_column(String, nullable=False)
    loan_officer_nmls_id: Mapped[str] = mapped_column(String, nullable=False)
    loan_officer_email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_officer_phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Links into People + licenses
    linked_person_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        nullable=True,
    )
    linked_state_license_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        nullable=True,
    )

    # Notes
    internal_notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    client_notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )

    # Relationships — same file
    activities: Mapped[list["MloLicensingOrderActivity"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    documents: Mapped[list["MloLicensingOrderDocument"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class MloLicensingOrderActivity(Base):
    """Activity log entries for MLO licensing orders."""

    __tablename__ = "mlo_licensing_order_activities"
    __table_args__ = (
        Index("idx_mlo_licensing_order_activities_order_id", "order_id"),
        Index("idx_mlo_licensing_order_activities_timestamp", "timestamp"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("mlo_licensing_orders.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    timestamp: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    event_type: Mapped[str] = mapped_column(String, nullable=False)
    message: Mapped[str] = mapped_column(String, nullable=False)

    # Relationships
    order: Mapped["MloLicensingOrder"] = relationship(back_populates="activities")


class MloLicensingOrderDocument(Base):
    """Documents attached to MLO licensing orders."""

    __tablename__ = "mlo_licensing_order_documents"
    __table_args__ = (
        Index("idx_mlo_licensing_order_documents_order_id", "order_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("mlo_licensing_orders.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    url: Mapped[str] = mapped_column(String, nullable=False)
    uploaded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )

    # Relationships
    order: Mapped["MloLicensingOrder"] = relationship(back_populates="documents")


__all__ = [
    "CompanyLicenseOrder",
    "CompanyLicenseOrderActivity",
    "CompanyLicenseOrderDocument",
    "CompanyLicenseOrderChecklistItem",
    "MloStateLicense",
    "MloLicensingOrder",
    "MloLicensingOrderActivity",
    "MloLicensingOrderDocument",
]
