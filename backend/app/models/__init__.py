from datetime import datetime, date
from typing import Any
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db import Base


class Apartment(Base):
    __tablename__ = "apartments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    building: Mapped[str] = mapped_column(String(50), nullable=False)
    zone: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # sapphire, ruby, metropolitan, ngoc_trai

    users: Mapped[list["User"]] = relationship("User", back_populates="apartment")


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(30), nullable=False, index=True)  # resident | manager
    apartment_id: Mapped[int | None] = mapped_column(ForeignKey("apartments.id"), nullable=True)

    apartment: Mapped[Apartment | None] = relationship("Apartment", back_populates="users")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="resident")
    tickets: Mapped[list["Ticket"]] = relationship("Ticket", back_populates="resident")


class Amenity(Base):
    __tablename__ = "amenities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # court, bbq, pool, gym
    open_time: Mapped[str] = mapped_column(String(10), nullable=False)  # HH:MM
    close_time: Mapped[str] = mapped_column(String(10), nullable=False)  # HH:MM
    requires_booking: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    min_duration_min: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    max_duration_min: Mapped[int] = mapped_column(Integer, default=120, nullable=False)
    advance_days_min: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    advance_days_max: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    max_per_day_per_apartment: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    slot_mode: Mapped[str] = mapped_column(String(20), default="free", nullable=False)  # free | shift
    shifts: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    allowed_zones: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    fee_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    rules: Mapped[str] = mapped_column(Text, default="", nullable=False)

    resources: Mapped[list["Resource"]] = relationship("Resource", back_populates="amenity")


class Resource(Base):
    __tablename__ = "resources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    amenity_id: Mapped[int] = mapped_column(ForeignKey("amenities.id"), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    location_detail: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    allowed_zones: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)  # optional resource-specific zone restriction (e.g. ngoc_trai BBQ)
    status: Mapped[str] = mapped_column(String(30), default="active", nullable=False)  # active | maintenance

    amenity: Mapped[Amenity] = relationship("Amenity", back_populates="resources")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="resource")


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    resident_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    apartment_id: Mapped[int | None] = mapped_column(ForeignKey("apartments.id"), nullable=True, index=True)
    resource_id: Mapped[int] = mapped_column(ForeignKey("resources.id"), nullable=False, index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, index=True)
    participants: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="confirmed", nullable=False, index=True)  # confirmed | cancelled
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    resident: Mapped[User] = relationship("User", back_populates="bookings")
    resource: Mapped[Resource] = relationship("Resource", back_populates="bookings")
    apartment: Mapped[Apartment | None] = relationship("Apartment")


class Ticket(Base):
    __tablename__ = "tickets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    resident_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(40), nullable=False, index=True)  # maintenance, cleaning, security, feedback
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    priority: Mapped[str] = mapped_column(String(30), nullable=False, index=True)  # low, medium, high, urgent
    suggested_category: Mapped[str | None] = mapped_column(String(40), nullable=True)
    suggested_priority: Mapped[str | None] = mapped_column(String(30), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="new", nullable=False, index=True)  # new, acknowledged, in_progress, done, closed
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, onupdate=datetime.now, nullable=False)

    resident: Mapped[User] = relationship("User", back_populates="tickets")
    assignments: Mapped[list["TicketAssignment"]] = relationship("TicketAssignment", back_populates="ticket")
    status_history: Mapped[list["TicketStatusHistory"]] = relationship("TicketStatusHistory", back_populates="ticket")


class TicketStatusHistory(Base):
    __tablename__ = "ticket_status_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticket_id: Mapped[int] = mapped_column(ForeignKey("tickets.id"), nullable=False, index=True)
    from_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    to_status: Mapped[str] = mapped_column(String(30), nullable=False)
    changed_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    changed_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)

    ticket: Mapped[Ticket] = relationship("Ticket", back_populates="status_history")


class Technician(Base):
    __tablename__ = "technicians"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    specialty: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # electric, plumbing, cleaning, security, landscape
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    assignments: Mapped[list["TicketAssignment"]] = relationship("TicketAssignment", back_populates="technician")


class TicketAssignment(Base):
    __tablename__ = "ticket_assignments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticket_id: Mapped[int] = mapped_column(ForeignKey("tickets.id"), nullable=False, index=True)
    technician_id: Mapped[int] = mapped_column(ForeignKey("technicians.id"), nullable=False, index=True)
    assigned_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    assigned_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)

    ticket: Mapped[Ticket] = relationship("Ticket", back_populates="assignments")
    technician: Mapped[Technician] = relationship("Technician", back_populates="assignments")


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    stats_json: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    draft_markdown: Mapped[str] = mapped_column(Text, nullable=False)
    final_markdown: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="draft", nullable=False)  # draft | approved
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, onupdate=datetime.now, nullable=False)


class ConversationLog(Base):
    __tablename__ = "conversation_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    thread_id: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(30), nullable=False)  # user | assistant | tool
    content: Mapped[str] = mapped_column(Text, nullable=False)
    tool_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)

