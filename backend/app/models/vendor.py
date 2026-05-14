"""Vendor management domain models: Vendor, VendorContract, VendorDueDiligence, VendorMonitoring, VendorOffboarding."""

from datetime import datetime
from typing import Optional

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
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSON, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


# ============================================
# VENDOR
# ============================================


class Vendor(Base):
    """Third-party vendor record with risk tier and PII access tracking."""

    __tablename__ = "Vendor"
    __table_args__ = (
        Index("idx_vendor_client_id", "clientId"),
        Index("idx_vendor_risk_tier", "riskTier"),
        Index("idx_vendor_status", "status"),
        Index("idx_vendor_next_review", "nextReviewDate"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    client_id: Mapped[str] = mapped_column("clientId", String, nullable=False)
    name: Mapped[str] = mapped_column("name", String, nullable=False)
    category: Mapped[str] = mapped_column("category", String, nullable=False)
    risk_tier: Mapped[str] = mapped_column("riskTier", String, nullable=False)
    description: Mapped[Optional[str]] = mapped_column("description", Text, nullable=True)
    access_pii: Mapped[bool] = mapped_column(
        "accessPII", Boolean, default=False, server_default="false", nullable=False
    )
    system_access: Mapped[list[str]] = mapped_column(
        "systemAccess", ARRAY(String), server_default="{}", nullable=False
    )
    owner_id: Mapped[Optional[str]] = mapped_column("ownerId", String, nullable=True)
    owner_name: Mapped[Optional[str]] = mapped_column("ownerName", String, nullable=True)
    status: Mapped[str] = mapped_column(
        "status", String, default="Active", server_default="Active", nullable=False
    )
    next_review_date: Mapped[Optional[datetime]] = mapped_column(
        "nextReviewDate", DateTime(timezone=True), nullable=True
    )
    notes: Mapped[Optional[str]] = mapped_column("notes", Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    contracts: Mapped[list["VendorContract"]] = relationship(
        back_populates="vendor",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    due_diligence: Mapped[list["VendorDueDiligence"]] = relationship(
        back_populates="vendor",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    monitoring_items: Mapped[list["VendorMonitoring"]] = relationship(
        back_populates="vendor",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    offboarding: Mapped[Optional["VendorOffboarding"]] = relationship(
        back_populates="vendor",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )
    incidents: Mapped[list["VendorIncident"]] = relationship(
        back_populates="vendor",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


# ============================================
# VENDOR CONTRACT
# ============================================


class VendorContract(Base):
    """Contract details for a vendor including SLA metrics and renewal dates."""

    __tablename__ = "VendorContract"
    __table_args__ = (
        Index("idx_vendor_contract_vendor_id", "vendorId"),
        Index("idx_vendor_contract_renewal", "renewalDate"),
        Index("idx_vendor_contract_expiration", "expirationDate"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    vendor_id: Mapped[str] = mapped_column(
        "vendorId",
        String,
        ForeignKey("Vendor.id", ondelete="CASCADE"),
        nullable=False,
    )
    effective_date: Mapped[datetime] = mapped_column(
        "effectiveDate", DateTime(timezone=True), nullable=False
    )
    renewal_date: Mapped[Optional[datetime]] = mapped_column(
        "renewalDate", DateTime(timezone=True), nullable=True
    )
    expiration_date: Mapped[Optional[datetime]] = mapped_column(
        "expirationDate", DateTime(timezone=True), nullable=True
    )
    auto_renew: Mapped[bool] = mapped_column(
        "autoRenew", Boolean, default=False, server_default="false", nullable=False
    )
    value: Mapped[Optional[float]] = mapped_column("value", Float, nullable=True)
    sla_metrics: Mapped[Optional[dict]] = mapped_column("slaMetrics", JSON, nullable=True)
    file_url: Mapped[Optional[str]] = mapped_column("fileUrl", String, nullable=True)
    file_name: Mapped[Optional[str]] = mapped_column("fileName", String, nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column("fileSizeBytes", Integer, nullable=True)
    alerts: Mapped[Optional[dict]] = mapped_column("alerts", JSON, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column("notes", Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    vendor: Mapped["Vendor"] = relationship(back_populates="contracts")


# ============================================
# VENDOR DUE DILIGENCE
# ============================================


class VendorDueDiligence(Base):
    """Due diligence records (SOC2, InfoSec, Insurance, etc.) for a vendor."""

    __tablename__ = "VendorDueDiligence"
    __table_args__ = (
        Index("idx_vendor_dd_vendor_id", "vendorId"),
        Index("idx_vendor_dd_status", "status"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    vendor_id: Mapped[str] = mapped_column(
        "vendorId",
        String,
        ForeignKey("Vendor.id", ondelete="CASCADE"),
        nullable=False,
    )
    type: Mapped[str] = mapped_column("type", String, nullable=False)
    status: Mapped[str] = mapped_column(
        "status", String, default="Missing", server_default="Missing", nullable=False
    )
    file_url: Mapped[Optional[str]] = mapped_column("fileUrl", String, nullable=True)
    file_name: Mapped[Optional[str]] = mapped_column("fileName", String, nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column("fileSizeBytes", Integer, nullable=True)
    completed_date: Mapped[Optional[datetime]] = mapped_column(
        "completedDate", DateTime(timezone=True), nullable=True
    )
    notes: Mapped[Optional[str]] = mapped_column("notes", Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    vendor: Mapped["Vendor"] = relationship(back_populates="due_diligence")


# ============================================
# VENDOR MONITORING
# ============================================


class VendorMonitoring(Base):
    """Ongoing monitoring events for a vendor (issues, SLA reviews, complaints, etc.)."""

    __tablename__ = "VendorMonitoring"
    __table_args__ = (
        Index("idx_vendor_monitoring_vendor_id", "vendorId"),
        Index("idx_vendor_monitoring_status", "status"),
        Index("idx_vendor_monitoring_date", "date"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    vendor_id: Mapped[str] = mapped_column(
        "vendorId",
        String,
        ForeignKey("Vendor.id", ondelete="CASCADE"),
        nullable=False,
    )
    date: Mapped[datetime] = mapped_column(
        "date", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    type: Mapped[str] = mapped_column("type", String, nullable=False)
    summary: Mapped[str] = mapped_column("summary", Text, nullable=False)
    risk_impact: Mapped[str] = mapped_column("riskImpact", String, nullable=False)
    status: Mapped[str] = mapped_column(
        "status", String, default="open", server_default="open", nullable=False
    )
    file_url: Mapped[Optional[str]] = mapped_column("fileUrl", String, nullable=True)
    file_name: Mapped[Optional[str]] = mapped_column("fileName", String, nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column("fileSizeBytes", Integer, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column("notes", Text, nullable=True)
    created_by_id: Mapped[Optional[str]] = mapped_column("createdById", String, nullable=True)
    created_by_name: Mapped[Optional[str]] = mapped_column("createdByName", String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    vendor: Mapped["Vendor"] = relationship(back_populates="monitoring_items")


# ============================================
# VENDOR OFFBOARDING
# ============================================


class VendorOffboarding(Base):
    """Offboarding record for a vendor including data destruction and access removal tracking."""

    __tablename__ = "VendorOffboarding"
    __table_args__ = (
        Index("idx_vendor_offboarding_vendor_id", "vendorId"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    vendor_id: Mapped[str] = mapped_column(
        "vendorId",
        String,
        ForeignKey("Vendor.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    date: Mapped[datetime] = mapped_column(
        "date", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    reason: Mapped[Optional[str]] = mapped_column("reason", Text, nullable=True)
    data_destroyed: Mapped[bool] = mapped_column(
        "dataDestroyed", Boolean, default=False, server_default="false", nullable=False
    )
    data_destruction_cert_url: Mapped[Optional[str]] = mapped_column(
        "dataDestructionCertUrl", String, nullable=True
    )
    data_destruction_cert_name: Mapped[Optional[str]] = mapped_column(
        "dataDestructionCertName", String, nullable=True
    )
    access_removed: Mapped[bool] = mapped_column(
        "accessRemoved", Boolean, default=False, server_default="false", nullable=False
    )
    final_invoice_paid: Mapped[bool] = mapped_column(
        "finalInvoicePaid", Boolean, default=False, server_default="false", nullable=False
    )
    replacement_vendor_id: Mapped[Optional[str]] = mapped_column(
        "replacementVendorId", String, nullable=True
    )
    replacement_vendor_name: Mapped[Optional[str]] = mapped_column(
        "replacementVendorName", String, nullable=True
    )
    final_notes: Mapped[Optional[str]] = mapped_column("finalNotes", Text, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        "completedAt", DateTime(timezone=True), nullable=True
    )
    created_by_id: Mapped[Optional[str]] = mapped_column("createdById", String, nullable=True)
    created_by_name: Mapped[Optional[str]] = mapped_column("createdByName", String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    vendor: Mapped["Vendor"] = relationship(back_populates="offboarding")


# ============================================
# VENDOR INCIDENT
# ============================================


class VendorIncident(Base):
    """Regulatory / operational incident record tied to a specific vendor."""

    __tablename__ = "VendorIncident"
    __table_args__ = (
        Index("idx_vendor_incident_vendor_id", "vendorId"),
        Index("idx_vendor_incident_status", "status"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    vendor_id: Mapped[str] = mapped_column(
        "vendorId",
        String,
        ForeignKey("Vendor.id", ondelete="CASCADE"),
        nullable=False,
    )
    date_reported: Mapped[datetime] = mapped_column(
        "date_reported", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    incident_type: Mapped[str] = mapped_column("incident_type", String, nullable=False)
    description: Mapped[str] = mapped_column("description", Text, nullable=False)
    consumer_impact: Mapped[bool] = mapped_column(
        "consumer_impact", Boolean, default=False, server_default="false", nullable=False
    )
    consumers_affected_count: Mapped[Optional[int]] = mapped_column(
        "consumers_affected_count", Integer, nullable=True
    )
    notified_regulators: Mapped[bool] = mapped_column(
        "notified_regulators", Boolean, default=False, server_default="false", nullable=False
    )
    regulator_notified: Mapped[Optional[str]] = mapped_column(
        "regulator_notified", Text, nullable=True
    )
    notification_date: Mapped[Optional[datetime]] = mapped_column(
        "notification_date", DateTime(timezone=True), nullable=True
    )
    resolution_date: Mapped[Optional[datetime]] = mapped_column(
        "resolution_date", DateTime(timezone=True), nullable=True
    )
    root_cause: Mapped[Optional[str]] = mapped_column("root_cause", Text, nullable=True)
    corrective_action: Mapped[Optional[str]] = mapped_column("corrective_action", Text, nullable=True)
    status: Mapped[str] = mapped_column(
        "status", String, default="open", server_default="open", nullable=False
    )
    severity: Mapped[str] = mapped_column(
        "severity", String, default="Medium", server_default="Medium", nullable=False
    )
    created_by_id: Mapped[Optional[str]] = mapped_column("created_by_id", String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        "created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updated_at", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    vendor: Mapped["Vendor"] = relationship(back_populates="incidents")


__all__ = [
    "Vendor",
    "VendorContract",
    "VendorDueDiligence",
    "VendorMonitoring",
    "VendorOffboarding",
    "VendorIncident",
]
