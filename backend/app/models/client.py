"""Client domain models: clients, contacts, notes, credentials, branding, branches, teams,
services, licensing settings, registered agents, company licenses/events,
fireflies meetings, pipeline activity, and compliance feed sources/items."""

__all__ = [
    "Client",
    "ClientContact",
    "ClientNote",
    "ClientCredential",
    "ClientTeamAssignment",
    "ClientBranding",
    "ClientDba",
    "ClientBrandingAsset",
    "ClientBranch",
    "ClientTeam",
    "ClientService",
    "ClientAlaCarteService",
    "ClientLicensingSetting",
    "RegisteredAgent",
    "CompanyLicense",
    "CompanyLicenseEvent",
    "FirefliesUnmatchedMeeting",
    "PipelineActivity",
    "ComplianceFeedSource",
    "ComplianceFeedItem",
]

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSON, JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    AlaCarteCategory,
    AlaCarteServiceKey,
    ClientStatus,
    ClientTier,
    FeeStructureType,
    WorkloadLevel,
)


# ============================================
# CLIENTS (main model)
# ============================================


class Client(Base):
    __tablename__ = "clients"
    __table_args__ = (
        Index("idx_clients_audit_status", "audit_status"),
        Index("idx_clients_nmls_id", "nmls_id"),
        Index("idx_clients_primary_ease_owner_id", "primary_ease_owner_id"),
        Index("idx_clients_status", "status"),
        Index("idx_clients_talentlms_branch", "talentlms_branch_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    nmls_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    logo: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("true")
    )
    status: Mapped[Optional[ClientStatus]] = mapped_column(
        nullable=True, server_default=text("'Active'")
    )
    audit_status: Mapped[str] = mapped_column(
        String, nullable=False, server_default=text("'Pending'")
    )
    risk_score: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2), nullable=True, server_default=text("0")
    )
    onboarding_completion_percent: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True, server_default=text("0")
    )
    handles_company_license_renewals: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("false")
    )
    handles_registered_agent: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("false")
    )
    company_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    entity_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state_of_formation: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    zip_code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    website: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    los: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    access_provided_to_los: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    nmls_access_provided: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    established_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    engagement_start: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    formation_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    tier: Mapped[Optional[ClientTier]] = mapped_column(nullable=True)
    workload: Mapped[Optional[WorkloadLevel]] = mapped_column(nullable=True)
    primary_ease_owner_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    relationship_owner_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL", onupdate="NO ACTION"),
        nullable=True,
    )
    fee_structure_type: Mapped[Optional[FeeStructureType]] = mapped_column(nullable=True)
    fee_structure_notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    number_of_employees: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    primary_contact: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    primary_contact_email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    primary_contact_phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    license_numbers: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    states_licensed: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    services: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    stripe_customer_id: Mapped[Optional[str]] = mapped_column(
        String, nullable=True, unique=True
    )
    stripe_subscription_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    subscription_status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    subscription_current_period_end: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    billing_email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    billing_status: Mapped[Optional[str]] = mapped_column(String, nullable=True, server_default=text("'current'"))
    clerk_org_id: Mapped[Optional[str]] = mapped_column(
        String, nullable=True, unique=True
    )
    talentlms_branch_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_audit_selection_method: Mapped[Optional[str]] = mapped_column(
        String, nullable=True
    )
    loan_audit_fixed_count: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True
    )
    loan_audit_percentage: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2), nullable=True
    )
    loan_audit_auto_create_cycles: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("false")
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True, server_default=func.now()
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships to models WITHIN this file
    # ------------------------------------------------------------------
    contacts: Mapped[list["ClientContact"]] = relationship(
        "ClientContact", back_populates="client", cascade="all, delete-orphan"
    )
    client_notes: Mapped[list["ClientNote"]] = relationship(
        "ClientNote", back_populates="client", cascade="all, delete-orphan"
    )
    credentials: Mapped[list["ClientCredential"]] = relationship(
        "ClientCredential", back_populates="client", cascade="all, delete-orphan"
    )
    team_assignments: Mapped[list["ClientTeamAssignment"]] = relationship(
        "ClientTeamAssignment", back_populates="client", cascade="all, delete-orphan"
    )
    branding: Mapped[Optional["ClientBranding"]] = relationship(
        "ClientBranding", back_populates="client", uselist=False, cascade="all, delete-orphan"
    )
    dbas: Mapped[list["ClientDba"]] = relationship(
        "ClientDba", back_populates="client", cascade="all, delete-orphan"
    )
    branches: Mapped[list["ClientBranch"]] = relationship(
        "ClientBranch", back_populates="client", cascade="all, delete-orphan"
    )
    teams: Mapped[list["ClientTeam"]] = relationship(
        "ClientTeam", back_populates="client", cascade="all, delete-orphan"
    )
    client_services: Mapped[list["ClientService"]] = relationship(
        "ClientService", back_populates="client", cascade="all, delete-orphan"
    )
    ala_carte_services: Mapped[list["ClientAlaCarteService"]] = relationship(
        "ClientAlaCarteService", back_populates="client", cascade="all, delete-orphan"
    )
    licensing_settings: Mapped[Optional["ClientLicensingSetting"]] = relationship(
        "ClientLicensingSetting", back_populates="client", uselist=False, cascade="all, delete-orphan"
    )
    registered_agents: Mapped[list["RegisteredAgent"]] = relationship(
        "RegisteredAgent", back_populates="client", cascade="all, delete-orphan"
    )
    company_licenses: Mapped[list["CompanyLicense"]] = relationship(
        "CompanyLicense", back_populates="client", cascade="all, delete-orphan"
    )
    company_license_events: Mapped[list["CompanyLicenseEvent"]] = relationship(
        "CompanyLicenseEvent", back_populates="client", cascade="all, delete-orphan"
    )

    # Relationships to models in OTHER files are NOT defined here.
    # Those models will define the ForeignKey and their own relationship() back.


# ============================================
# CLIENT CONTACTS
# ============================================


class ClientContact(Base):
    __tablename__ = "client_contacts"
    __table_args__ = (
        Index("idx_client_contacts_client_id", "client_id"),
        Index("idx_client_contacts_email", "email"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    roles: Mapped[Optional[list[str]]] = mapped_column(ARRAY(String), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="contacts")


# ============================================
# CLIENT NOTES
# ============================================


class ClientNote(Base):
    __tablename__ = "client_notes"
    __table_args__ = (
        Index("idx_client_notes_client_id", "client_id"),
        Index("idx_client_notes_created_at", "created_at"),
        Index("idx_client_notes_created_by", "created_by"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    author_name: Mapped[str] = mapped_column(String, nullable=False)
    created_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    tags: Mapped[Optional[list[str]]] = mapped_column(ARRAY(String), nullable=True)
    associated_service: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="client_notes")
    # creator relationship defined in auth module (public_users side)


# ============================================
# CLIENT CREDENTIALS
# ============================================


class ClientCredential(Base):
    __tablename__ = "client_credentials"
    __table_args__ = (
        Index("idx_client_credentials_client_id", "client_id"),
        Index("idx_client_credentials_service", "service"),
        Index("idx_client_credentials_talentlms_branch", "talentlms_branch_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    service: Mapped[str] = mapped_column(String, nullable=False)
    platform: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    username: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    password_encrypted: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    talentlms_branch_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="credentials")


# ============================================
# CLIENT TEAM ASSIGNMENTS
# ============================================


class ClientTeamAssignment(Base):
    __tablename__ = "client_team_assignments"
    __table_args__ = (
        UniqueConstraint(
            "client_id", "user_id", "role",
            name="client_team_assignments_client_user_role_unique",
        ),
        Index("idx_client_team_assignments_client_id", "client_id"),
        Index("idx_client_team_assignments_user_id", "user_id"),
        Index("idx_client_team_assignments_role", "role"),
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
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    role: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True, server_default=func.now()
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True, server_default=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="team_assignments")
    # user relationship defined in auth module (public_users side)


# ============================================
# CLIENT BRANDING
# ============================================


class ClientBranding(Base):
    __tablename__ = "client_branding"
    __table_args__ = (
        UniqueConstraint("client_id", name="client_branding_client_id_unique"),
        Index("idx_client_branding_client_id", "client_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    legal_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    primary_dba: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    primary_website: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    primary_logo_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="branding")
    dbas: Mapped[list["ClientDba"]] = relationship(
        "ClientDba", back_populates="branding", cascade="all, delete-orphan"
    )


# ============================================
# CLIENT DBAS
# ============================================


class ClientDba(Base):
    __tablename__ = "client_dbas"
    __table_args__ = (
        Index("idx_client_dbas_branding_id", "branding_id"),
        Index("idx_client_dbas_client_id", "client_id"),
        Index("idx_client_dbas_is_primary", "is_primary"),
        Index("idx_client_dbas_is_active", "is_active"),
        Index("idx_client_dbas_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    branding_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("client_branding.id", ondelete="CASCADE"),
        nullable=False,
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    dba_name: Mapped[str] = mapped_column(String, nullable=False)
    nmls_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    logo_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state_jurisdictions: Mapped[Optional[list[str]]] = mapped_column(
        ARRAY(String), server_default=text("'{}'::text[]"), nullable=True
    )
    is_primary: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    branding: Mapped["ClientBranding"] = relationship(
        "ClientBranding", back_populates="dbas"
    )
    client: Mapped["Client"] = relationship("Client", back_populates="dbas")
    branding_assets: Mapped[Optional["ClientBrandingAsset"]] = relationship(
        "ClientBrandingAsset", back_populates="dba", uselist=False, cascade="all, delete-orphan"
    )
    teams: Mapped[list["ClientTeam"]] = relationship(
        "ClientTeam", back_populates="dba"
    )


# ============================================
# CLIENT BRANDING ASSETS
# ============================================


class ClientBrandingAsset(Base):
    __tablename__ = "client_branding_assets"
    __table_args__ = (
        Index("idx_client_branding_assets_dba_id", "dba_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    dba_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("client_dbas.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    style_guide_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    letterhead_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    brand_folder_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    dba: Mapped["ClientDba"] = relationship(
        "ClientDba", back_populates="branding_assets"
    )


# ============================================
# CLIENT BRANCHES
# ============================================


class ClientBranch(Base):
    __tablename__ = "client_branches"
    __table_args__ = (
        Index("idx_client_branches_client_id", "client_id"),
        Index("idx_client_branches_is_main_office", "is_main_office"),
        Index("idx_client_branches_is_active", "is_active"),
        Index("idx_client_branches_manager_id", "manager_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    nmls_branch_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    zip_code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    website: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_main_office: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
    )
    manager_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", ondelete="SET NULL"),
        nullable=True,
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="branches")
    # manager relationship defined in team module (people side)
    teams: Mapped[list["ClientTeam"]] = relationship(
        "ClientTeam", back_populates="branch"
    )


# ============================================
# CLIENT TEAMS
# ============================================


class ClientTeam(Base):
    __tablename__ = "client_teams"
    __table_args__ = (
        Index("idx_client_teams_client_id", "client_id"),
        Index("idx_client_teams_team_type", "team_type"),
        Index("idx_client_teams_branch_id", "branch_id"),
        Index("idx_client_teams_dba_id", "dba_id"),
        Index("idx_client_teams_is_active", "is_active"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    team_type: Mapped[str] = mapped_column(String, nullable=False)
    branch_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("client_branches.id", ondelete="SET NULL"),
        nullable=True,
    )
    dba_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("client_dbas.id", ondelete="SET NULL"),
        nullable=True,
    )
    manager_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", ondelete="SET NULL"),
        nullable=True,
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="teams")
    branch: Mapped[Optional["ClientBranch"]] = relationship(
        "ClientBranch", back_populates="teams"
    )
    dba: Mapped[Optional["ClientDba"]] = relationship(
        "ClientDba", back_populates="teams"
    )
    # manager relationship defined in team module (people side)


# ============================================
# CLIENT SERVICES
# ============================================


class ClientService(Base):
    __tablename__ = "client_services"
    __table_args__ = (
        UniqueConstraint(
            "client_id", "service_id", name="idx_client_services_unique"
        ),
        Index("idx_client_services_client_id", "client_id"),
        Index("idx_client_services_service_id", "service_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    service_id: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="client_services")


# ============================================
# CLIENT A LA CARTE SERVICES
# ============================================


class ClientAlaCarteService(Base):
    __tablename__ = "client_ala_carte_services"
    __table_args__ = (
        UniqueConstraint(
            "client_id", "service_key",
            name="idx_client_ala_carte_services_unique",
        ),
        Index("idx_client_ala_carte_services_client_id", "client_id"),
        Index("idx_client_ala_carte_services_service_key", "service_key"),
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
    service_key: Mapped[AlaCarteServiceKey] = mapped_column(nullable=False)
    category: Mapped[AlaCarteCategory] = mapped_column(nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    client: Mapped["Client"] = relationship(
        "Client", back_populates="ala_carte_services"
    )


# ============================================
# CLIENT LICENSING SETTINGS
# ============================================


class ClientLicensingSetting(Base):
    __tablename__ = "client_licensing_settings"
    __table_args__ = (
    )

    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        primary_key=True,
    )
    is_ease_primary_ra: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    client: Mapped["Client"] = relationship(
        "Client", back_populates="licensing_settings"
    )


# ============================================
# REGISTERED AGENTS
# ============================================


class RegisteredAgent(Base):
    __tablename__ = "registered_agents"
    __table_args__ = (
        Index("idx_registered_agents_client_id", "client_id"),
        Index("idx_registered_agents_state", "state"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    state: Mapped[str] = mapped_column(String, nullable=False)
    provider: Mapped[str] = mapped_column(String, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    client: Mapped["Client"] = relationship("Client", back_populates="registered_agents")


# ============================================
# COMPANY LICENSES
# ============================================


class CompanyLicense(Base):
    __tablename__ = "company_licenses"
    __table_args__ = (
        Index("idx_company_licenses_client_id", "client_id"),
        Index("idx_company_licenses_state", "state"),
        Index("idx_company_licenses_status", "status"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    state: Mapped[str] = mapped_column(String, nullable=False)
    license_name_type: Mapped[str] = mapped_column(String, nullable=False)
    license_number: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    effective_date: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    expires_date: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ease_ra: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    renewal_status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ra_owner: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ra_status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ra_due: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    dbas: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    next_state_due: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    risk: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    raw_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )
    deleted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    client: Mapped["Client"] = relationship(
        "Client", back_populates="company_licenses"
    )
    events: Mapped[list["CompanyLicenseEvent"]] = relationship(
        "CompanyLicenseEvent",
        back_populates="license",
        foreign_keys="[CompanyLicenseEvent.license_id]",
    )


# ============================================
# COMPANY LICENSE EVENTS
# ============================================


class CompanyLicenseEvent(Base):
    __tablename__ = "company_license_events"
    __table_args__ = (
        Index("idx_company_license_events_client_id", "client_id"),
        Index("idx_company_license_events_license_id", "license_id"),
        Index("idx_company_license_events_jurisdiction", "jurisdiction"),
        Index("idx_company_license_events_due_date", "event_due_date"),
        Index("idx_company_license_events_status", "status"),
        Index("idx_company_license_events_assigned_to", "assigned_to_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    license_id: Mapped[Optional[str]] = mapped_column(
        String,
        ForeignKey("company_licenses.id", ondelete="SET NULL"),
        nullable=True,
    )
    entity_name: Mapped[str] = mapped_column(String, nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String, nullable=False)
    registration_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    event_name: Mapped[str] = mapped_column(String, nullable=False)
    event_type: Mapped[str] = mapped_column(String, nullable=False)
    event_due_date: Mapped[date] = mapped_column(Date, nullable=False)
    assigned_to_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    filing_fee: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    status: Mapped[str] = mapped_column(
        String, nullable=False, server_default=text("'Incomplete'")
    )
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    completed_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    client: Mapped["Client"] = relationship(
        "Client", back_populates="company_license_events"
    )
    license: Mapped[Optional["CompanyLicense"]] = relationship(
        "CompanyLicense",
        back_populates="events",
        foreign_keys=[license_id],
    )
    # assigned_to relationship defined in auth module (public_users side)


# ============================================
# FIREFLIES UNMATCHED MEETINGS
# ============================================


class FirefliesUnmatchedMeeting(Base):
    __tablename__ = "fireflies_unmatched_meetings"
    __table_args__ = (
        Index(
            "idx_fireflies_unmatched_meetings_fireflies_id",
            "fireflies_meeting_id",
        ),
        Index(
            "idx_fireflies_unmatched_meetings_processed_at",
            "processed_at",
        ),
        Index(
            "idx_fireflies_unmatched_meetings_meeting_date",
            "meeting_date",
        ),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    fireflies_meeting_id: Mapped[str] = mapped_column(
        String, nullable=False, unique=True
    )
    meeting_title: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    meeting_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    transcript_summary: Mapped[str] = mapped_column(Text, nullable=False)
    participant_emails: Mapped[Optional[list[str]]] = mapped_column(
        ARRAY(String), server_default=text("'{}'::text[]"), nullable=True
    )
    fireflies_meeting_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    raw_webhook_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    processed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


# ============================================
# PIPELINE ACTIVITY
# ============================================


class PipelineActivity(Base):
    """Note: Prisma model uses camelCase column names (loanNumber, closedLoan, etc.).
    The __tablename__ matches the Prisma model name since no @@map directive exists."""

    __tablename__ = "PipelineActivity"
    __table_args__ = (
        Index("idx_pipeline_activity_loan_number", "loanNumber"),
        Index("idx_pipeline_activity_completed_at", "completedAt"),
        Index("idx_pipeline_activity_completed_by", "completedBy"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    loanNumber: Mapped[str] = mapped_column("loanNumber", String, nullable=False)
    closedLoan: Mapped[bool] = mapped_column(
        "closedLoan", Boolean, nullable=False, server_default=text("false")
    )
    nonClosed: Mapped[bool] = mapped_column(
        "nonClosed", Boolean, nullable=False, server_default=text("false")
    )
    updatedFees: Mapped[bool] = mapped_column(
        "updatedFees", Boolean, nullable=False, server_default=text("false")
    )
    completedBy: Mapped[str] = mapped_column("completedBy", String, nullable=False)
    completedAt: Mapped[datetime] = mapped_column(
        "completedAt", DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(
        "createdAt", DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ============================================
# COMPLIANCE FEED SOURCES
# ============================================


class ComplianceFeedSource(Base):
    __tablename__ = "compliance_feed_sources"
    __table_args__ = (
        Index("idx_feed_sources_active", "is_active"),
        Index("idx_feed_sources_type", "source_type"),
        Index("idx_feed_sources_state", "state_code"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)
    source_type: Mapped[str] = mapped_column(String, nullable=False)
    regulator: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state_code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    apify_actor_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    selector_config: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True, server_default=text("'{}'::json")
    )
    scraping_method: Mapped[str] = mapped_column(
        String, nullable=False, server_default=text("'rss'")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
    )
    last_scraped_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_success_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_error: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    error_count: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    success_rate: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    items: Mapped[list["ComplianceFeedItem"]] = relationship(
        "ComplianceFeedItem", back_populates="source", cascade="all, delete-orphan"
    )


# ============================================
# COMPLIANCE FEED ITEMS
# ============================================


class ComplianceFeedItem(Base):
    __tablename__ = "compliance_feed_items"
    __table_args__ = (
        Index("idx_feed_items_source", "source_id"),
        Index("idx_feed_items_status", "status"),
        Index("idx_feed_items_posted_date", "posted_date"),
        Index("idx_feed_items_state", "state_code"),
        Index("idx_feed_items_type", "item_type"),
        Index("idx_feed_items_content_hash", "content_hash"),
        Index("idx_feed_items_regulator", "regulator"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    source_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("compliance_feed_sources.id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    link: Mapped[str] = mapped_column(String, nullable=False)
    summary: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    posted_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    state_code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    regulator: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    item_type: Mapped[str] = mapped_column(String, nullable=False)
    tags: Mapped[Optional[list[str]]] = mapped_column(
        ARRAY(String), server_default=text("'{}'::text[]"), nullable=True
    )
    status: Mapped[str] = mapped_column(
        String, nullable=False, server_default=text("'new'")
    )
    reviewed_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id"),
        nullable=True,
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    content_hash: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    raw_data: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True, server_default=text("'{}'::json")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    source: Mapped["ComplianceFeedSource"] = relationship(
        "ComplianceFeedSource", back_populates="items"
    )
    # reviewer relationship defined in auth module (public_users side)
