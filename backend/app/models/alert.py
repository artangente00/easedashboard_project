"""Alert domain models: AlertTemplate, Alert, AlertRecipient."""

from datetime import datetime
from typing import Optional

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSON, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    AlertDeliveryStatus,
    AlertStatus,
    AlertType,
)


# ============================================
# ALERT TEMPLATE
# ============================================


class AlertTemplate(Base):
    """Reusable email alert templates with subject and body."""

    __tablename__ = "AlertTemplate"
    __table_args__ = (
        Index("idx_alert_templates_created_by", "createdByUserId"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    name: Mapped[str] = mapped_column("name", String, nullable=False)
    description: Mapped[Optional[str]] = mapped_column("description", String, nullable=True)
    subject: Mapped[str] = mapped_column("subject", String, nullable=False)
    body_html: Mapped[Optional[str]] = mapped_column("bodyHtml", String, nullable=True)
    body_text: Mapped[str] = mapped_column("bodyText", String, nullable=False)

    created_by_user_id: Mapped[Optional[str]] = mapped_column(
        "createdByUserId", String, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )


# ============================================
# ALERT
# ============================================


class Alert(Base):
    """Alert/notification sent to recipients, supports scheduling and HTML/text bodies."""

    __tablename__ = "Alert"
    __table_args__ = (
        Index("idx_alerts_status", "status"),
        Index("idx_alerts_type", "type"),
        Index("idx_alerts_created_by", "createdByUserId"),
        Index("idx_alerts_send_at", "sendAt"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    type: Mapped[AlertType] = mapped_column("type", nullable=False)
    status: Mapped[AlertStatus] = mapped_column(
        "status", default=AlertStatus.DRAFT, server_default="DRAFT", nullable=False
    )

    from_address: Mapped[str] = mapped_column("fromAddress", String, nullable=False)
    subject: Mapped[str] = mapped_column("subject", String, nullable=False)
    body_html: Mapped[Optional[str]] = mapped_column("bodyHtml", String, nullable=True)
    body_text: Mapped[str] = mapped_column("bodyText", String, nullable=False)

    # JSON object for original filters
    filters: Mapped[Optional[dict]] = mapped_column("filters", JSON, nullable=True)

    # Scheduling
    send_at: Mapped[Optional[datetime]] = mapped_column(
        "sendAt", DateTime(timezone=True), nullable=True
    )
    sent_at: Mapped[Optional[datetime]] = mapped_column(
        "sentAt", DateTime(timezone=True), nullable=True
    )

    created_by_user_id: Mapped[Optional[str]] = mapped_column(
        "createdByUserId", String, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    recipients: Mapped[list["AlertRecipient"]] = relationship(
        back_populates="alert",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


# ============================================
# ALERT RECIPIENT
# ============================================


class AlertRecipient(Base):
    """Individual recipient of an alert with delivery tracking."""

    __tablename__ = "AlertRecipient"
    __table_args__ = (
        Index("idx_alert_recipients_alert_id", "alertId"),
        Index("idx_alert_recipients_client_id", "clientId"),
        Index("idx_alert_recipients_email", "email"),
        Index("idx_alert_recipients_delivery_status", "deliveryStatus"),
    )

    id: Mapped[str] = mapped_column("id", String, primary_key=True)
    alert_id: Mapped[str] = mapped_column(
        "alertId",
        String,
        ForeignKey("Alert.id", ondelete="CASCADE"),
        nullable=False,
    )

    client_id: Mapped[Optional[str]] = mapped_column("clientId", String, nullable=True)
    contact_id: Mapped[Optional[str]] = mapped_column("contactId", String, nullable=True)

    email: Mapped[str] = mapped_column("email", String, nullable=False)

    # PostgreSQL string arrays
    state_list: Mapped[list[str]] = mapped_column(
        "stateList", ARRAY(String), server_default="{}", nullable=False
    )
    license_type_list: Mapped[list[str]] = mapped_column(
        "licenseTypeList", ARRAY(String), server_default="{}", nullable=False
    )

    delivery_status: Mapped[AlertDeliveryStatus] = mapped_column(
        "deliveryStatus",
        default=AlertDeliveryStatus.PENDING,
        server_default="PENDING",
        nullable=False,
    )
    delivery_error: Mapped[Optional[str]] = mapped_column(
        "deliveryError", String, nullable=True
    )

    sent_at: Mapped[Optional[datetime]] = mapped_column(
        "sentAt", DateTime(timezone=True), nullable=True
    )
    opened_at: Mapped[Optional[datetime]] = mapped_column(
        "openedAt", DateTime(timezone=True), nullable=True
    )
    clicked_at: Mapped[Optional[datetime]] = mapped_column(
        "clickedAt", DateTime(timezone=True), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    alert: Mapped["Alert"] = relationship(back_populates="recipients")


__all__ = [
    "AlertTemplate",
    "Alert",
    "AlertRecipient",
]
