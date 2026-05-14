"""Team & HR domain models: people, employees, compensation, time, PTO, benefits, HR docs, checklists."""

from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional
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
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    AgreementStatus,
    BenefitType,
    ChecklistItemCategory,
    ChecklistItemStatus,
    ChecklistStatus,
    ChecklistType,
    CoverageLevel,
    EmploymentStatus,
    EmploymentType,
    HRDocumentType,
    PTORequestStatus,
    PTORequestType,
    PayFrequency,
    PayType,
    TimeEntryStatus,
    WorkerClassification,
)


# ---------------------------------------------------------------------------
# people
# ---------------------------------------------------------------------------
class Person(Base):
    __tablename__ = "people"
    __table_args__ = (
        Index("idx_people_client_id", "client_id"),
        Index("idx_people_nmls_id", "nmls_id"),
        Index("idx_people_email", "email"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )
    full_name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    nmls_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    role: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Extended basic fields
    acceptable_variations: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_owner_or_exec: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    company_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    dba: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_registered_branch_or_team: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    branch_team: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    worker_classification: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_remote_worker: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    employment_status: Mapped[Optional[str]] = mapped_column(String, default="Active", nullable=True)
    termination_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    employment_notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Extended contact fields
    phone_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    website_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Social media URLs
    linkedin_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    facebook_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    twitter_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    instagram_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reddit_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    tiktok_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    youtube_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    google_business_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    zillow_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    linktree_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    vimeo_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    yelp_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    alignable_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mortgage_matchup_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    experience_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # State licenses (51 states/territories) -----------------------------------
    licensed_in_alabama: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_alaska: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_arizona: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_arkansas: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_california: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_colorado: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_connecticut: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_delaware: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_district_of_columbia: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_florida: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_georgia: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_hawaii: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_idaho: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_illinois: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_indiana: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_iowa: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_kansas: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_kentucky: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_louisiana: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_maine: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_maryland: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_massachusetts: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_michigan: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_minnesota: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_mississippi: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_missouri: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_montana: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_nebraska: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_nevada: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_new_hampshire: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_new_jersey: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_new_mexico: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_new_york: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_north_carolina: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_north_dakota: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_ohio: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_oklahoma: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_oregon: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_pennsylvania: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_puerto_rico: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_rhode_island: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_south_carolina: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_south_dakota: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_tennessee: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_texas: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_utah: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_vermont: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_virginia: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_washington: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_west_virginia: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_wisconsin: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    licensed_in_wyoming: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)

    # Timestamps
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True
    )

    # Relationships (within this module)
    contract_documents: Mapped[list["HRDocument"]] = relationship(
        "HRDocument", back_populates="person", foreign_keys="HRDocument.person_id"
    )


# ---------------------------------------------------------------------------
# employees
# ---------------------------------------------------------------------------
class Employee(Base):
    __tablename__ = "employees"
    __table_args__ = (
        Index("idx_employees_user_id", "user_id"),
        Index("idx_employees_employee_id", "employee_id"),
        Index("idx_employees_manager_id", "manager_id"),
        Index("idx_employees_employment_status", "employment_status"),
        Index("idx_employees_worker_classification", "worker_classification"),
        Index("idx_employees_department", "department"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        unique=True,
        nullable=True,
    )
    employee_id: Mapped[str] = mapped_column(String, unique=True, nullable=False)

    # Personal Information
    first_name: Mapped[str] = mapped_column(String, nullable=False)
    last_name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    ssn_encrypted: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Employment Details
    hire_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    termination_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    employment_type: Mapped[EmploymentType] = mapped_column(nullable=False)
    employment_status: Mapped[EmploymentStatus] = mapped_column(
        default=EmploymentStatus.ACTIVE, nullable=False
    )
    worker_classification: Mapped[WorkerClassification] = mapped_column(nullable=False)

    # Position
    position: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    manager_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Work Schedule
    expected_hours_per_week: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2), nullable=True
    )
    min_hours_per_week: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2), nullable=True
    )
    max_hours_per_week: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2), nullable=True
    )

    # Agreement Document Link
    employment_agreement_document_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("hr_documents.id", ondelete="SET NULL"),
        unique=True,
        nullable=True,
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Self-referential manager relationship
    manager: Mapped[Optional["Employee"]] = relationship(
        "Employee",
        remote_side="Employee.id",
        back_populates="direct_reports",
        foreign_keys=[manager_id],
    )
    direct_reports: Mapped[list["Employee"]] = relationship(
        "Employee",
        back_populates="manager",
        foreign_keys="Employee.manager_id",
    )

    # Employment agreement relationship
    employment_agreement: Mapped[Optional["HRDocument"]] = relationship(
        "HRDocument",
        back_populates="employee_agreement",
        foreign_keys=[employment_agreement_document_id],
    )

    # One-to-many relationships within this module
    compensation_history: Mapped[list["CompensationHistory"]] = relationship(
        "CompensationHistory", back_populates="employee"
    )
    time_entries: Mapped[list["TimeEntry"]] = relationship(
        "TimeEntry", back_populates="employee"
    )
    pto_requests: Mapped[list["PTORequest"]] = relationship(
        "PTORequest", back_populates="employee"
    )
    pto_balances: Mapped[list["PTOBalance"]] = relationship(
        "PTOBalance", back_populates="employee"
    )
    benefits_enrollments: Mapped[list["BenefitsEnrollment"]] = relationship(
        "BenefitsEnrollment", back_populates="employee"
    )
    hr_documents: Mapped[list["HRDocument"]] = relationship(
        "HRDocument", back_populates="employee", foreign_keys="HRDocument.employee_id"
    )
    employee_checklists: Mapped[list["EmployeeChecklist"]] = relationship(
        "EmployeeChecklist", back_populates="employee"
    )


# ---------------------------------------------------------------------------
# compensation_history
# ---------------------------------------------------------------------------
class CompensationHistory(Base):
    __tablename__ = "compensation_history"
    __table_args__ = (
        Index("idx_compensation_history_employee_id", "employee_id"),
        Index("idx_compensation_history_effective_date", "effective_date"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    employee_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
    )

    pay_type: Mapped[PayType] = mapped_column(nullable=False)
    pay_rate: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    pay_frequency: Mapped[PayFrequency] = mapped_column(nullable=False)

    effective_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    changed_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    employee: Mapped["Employee"] = relationship(
        "Employee", back_populates="compensation_history"
    )


# ---------------------------------------------------------------------------
# time_entries
# ---------------------------------------------------------------------------
class TimeEntry(Base):
    __tablename__ = "time_entries"
    __table_args__ = (
        UniqueConstraint(
            "employee_id", "week_start_date", name="idx_time_entries_employee_week_unique"
        ),
        Index("idx_time_entries_employee_id", "employee_id"),
        Index("idx_time_entries_week_start", "week_start_date"),
        Index("idx_time_entries_status", "status"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    employee_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
    )

    week_start_date: Mapped[date] = mapped_column(Date, nullable=False)
    week_end_date: Mapped[date] = mapped_column(Date, nullable=False)

    total_hours: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    regular_hours: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    overtime_hours: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)

    status: Mapped[TimeEntryStatus] = mapped_column(
        default=TimeEntryStatus.DRAFT, nullable=False
    )

    submitted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    approved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    approved_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Daily breakdown stored as JSONB
    daily_breakdown: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    employee: Mapped["Employee"] = relationship(
        "Employee", back_populates="time_entries"
    )


# ---------------------------------------------------------------------------
# pto_requests
# ---------------------------------------------------------------------------
class PTORequest(Base):
    __tablename__ = "pto_requests"
    __table_args__ = (
        Index("idx_pto_requests_employee_id", "employee_id"),
        Index("idx_pto_requests_status", "status"),
        Index("idx_pto_requests_start_date", "start_date"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    employee_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
    )

    request_type: Mapped[PTORequestType] = mapped_column(nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    total_days: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)

    status: Mapped[PTORequestStatus] = mapped_column(
        default=PTORequestStatus.SUBMITTED, nullable=False
    )

    submitted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    approved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    denied_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    approved_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    denied_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )

    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    denial_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    employee: Mapped["Employee"] = relationship(
        "Employee", back_populates="pto_requests"
    )


# ---------------------------------------------------------------------------
# pto_balances
# ---------------------------------------------------------------------------
class PTOBalance(Base):
    __tablename__ = "pto_balances"
    __table_args__ = (
        UniqueConstraint(
            "employee_id", "year", name="idx_pto_balances_employee_year_unique"
        ),
        Index("idx_pto_balances_employee_id", "employee_id"),
        Index("idx_pto_balances_year", "year"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    employee_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
    )

    year: Mapped[int] = mapped_column(Integer, nullable=False)

    pto_accrued: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0, nullable=False)
    pto_used: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0, nullable=False)
    pto_balance: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0, nullable=False)

    sick_accrued: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0, nullable=False)
    sick_used: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0, nullable=False)
    sick_balance: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0, nullable=False)

    # Accrual settings stored as JSONB
    accrual_settings: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    employee: Mapped["Employee"] = relationship(
        "Employee", back_populates="pto_balances"
    )


# ---------------------------------------------------------------------------
# benefits_enrollments
# ---------------------------------------------------------------------------
class BenefitsEnrollment(Base):
    __tablename__ = "benefits_enrollments"
    __table_args__ = (
        Index("idx_benefits_enrollments_employee_id", "employee_id"),
        Index("idx_benefits_enrollments_benefit_type", "benefit_type"),
        Index("idx_benefits_enrollments_is_active", "is_active"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    employee_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
    )

    benefit_type: Mapped[BenefitType] = mapped_column(nullable=False)
    plan_name: Mapped[str] = mapped_column(String, nullable=False)
    coverage_level: Mapped[CoverageLevel] = mapped_column(nullable=False)

    enrollment_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    effective_date: Mapped[date] = mapped_column(Date, nullable=False)
    termination_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    employee_contribution: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=0, nullable=False
    )
    company_contribution: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=0, nullable=False
    )

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Enrollment form document reference (FK column only -- document in another module)
    enrollment_form_document_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    employee: Mapped["Employee"] = relationship(
        "Employee", back_populates="benefits_enrollments"
    )


# ---------------------------------------------------------------------------
# hr_documents
# ---------------------------------------------------------------------------
class HRDocument(Base):
    __tablename__ = "hr_documents"
    __table_args__ = (
        Index("idx_hr_documents_employee_id", "employee_id"),
        Index("idx_hr_documents_person_id", "person_id"),
        Index("idx_hr_documents_document_type", "document_type"),
        Index("idx_hr_documents_is_active", "is_active"),
        Index("idx_hr_documents_agreement_status", "agreement_status"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    employee_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=True,
    )
    person_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", ondelete="CASCADE"),
        nullable=True,
    )

    document_type: Mapped[HRDocumentType] = mapped_column(nullable=False)

    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    file_path: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    requires_signature: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    assigned_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    signed_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    signed_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )

    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Agreement-specific fields
    agreement_start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    agreement_end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    agreement_status: Mapped[Optional[AgreementStatus]] = mapped_column(nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    employee: Mapped[Optional["Employee"]] = relationship(
        "Employee", back_populates="hr_documents", foreign_keys=[employee_id]
    )
    employee_agreement: Mapped[Optional["Employee"]] = relationship(
        "Employee", back_populates="employment_agreement", foreign_keys="Employee.employment_agreement_document_id"
    )
    person: Mapped[Optional["Person"]] = relationship(
        "Person", back_populates="contract_documents", foreign_keys=[person_id]
    )


# ---------------------------------------------------------------------------
# employee_checklists
# ---------------------------------------------------------------------------
class EmployeeChecklist(Base):
    __tablename__ = "employee_checklists"
    __table_args__ = (
        Index("idx_employee_checklists_employee_id", "employee_id"),
        Index("idx_employee_checklists_checklist_type", "checklist_type"),
        Index("idx_employee_checklists_status", "status"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    employee_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
    )

    checklist_type: Mapped[ChecklistType] = mapped_column(nullable=False)
    status: Mapped[ChecklistStatus] = mapped_column(
        default=ChecklistStatus.NOT_STARTED, nullable=False
    )

    started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    assigned_to_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    employee: Mapped["Employee"] = relationship(
        "Employee", back_populates="employee_checklists"
    )
    items: Mapped[list["ChecklistItem"]] = relationship(
        "ChecklistItem", back_populates="checklist"
    )


# ---------------------------------------------------------------------------
# checklist_items
# ---------------------------------------------------------------------------
class ChecklistItem(Base):
    __tablename__ = "checklist_items"
    __table_args__ = (
        Index("idx_checklist_items_checklist_id", "checklist_id"),
        Index("idx_checklist_items_status", "status"),
        Index("idx_checklist_items_category", "category"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()")
    )
    checklist_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("employee_checklists.id", ondelete="CASCADE"),
        nullable=False,
    )

    item_text: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[ChecklistItemCategory] = mapped_column(nullable=False)

    status: Mapped[ChecklistItemStatus] = mapped_column(
        default=ChecklistItemStatus.PENDING, nullable=False
    )

    assigned_to_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    completed_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    checklist: Mapped["EmployeeChecklist"] = relationship(
        "EmployeeChecklist", back_populates="items"
    )


__all__ = [
    "Person",
    "Employee",
    "CompensationHistory",
    "TimeEntry",
    "PTORequest",
    "PTOBalance",
    "BenefitsEnrollment",
    "HRDocument",
    "EmployeeChecklist",
    "ChecklistItem",
]
