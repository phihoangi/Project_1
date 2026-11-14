from datetime import date, datetime
from typing import Any
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str
    password: str = "demo123"


class QuickSwitchRequest(BaseModel):
    user_id: int


class UserInfoResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    apartment_id: int | None = None
    apartment_code: str | None = None
    building: str | None = None
    zone: str | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserInfoResponse


class ChatRequest(BaseModel):
    thread_id: str | None = None
    message: str = Field(..., min_length=1)


class ConfirmRequest(BaseModel):
    thread_id: str
    approved: bool
    note: str | None = None


class PendingActionSchema(BaseModel):
    action_id: str
    action_type: str
    title: str
    summary: dict[str, Any]
    message: str


class ChatResponse(BaseModel):
    thread_id: str
    reply: str
    pending_action: PendingActionSchema | None = None
    tool_trace: list[dict[str, Any]] = []


class CreateBookingRequest(BaseModel):
    resource_id: int
    date: str  # YYYY-MM-DD
    start_time: str  # HH:MM
    duration_min: int = 60
    participants: int = 2


class CreateTicketRequest(BaseModel):
    category: str | None = None
    description: str = Field(..., min_length=5)
    location: str = Field(..., min_length=2)
    priority: str | None = None


class AssignTicketRequest(BaseModel):
    technician_id: int
    note: str = ""


class UpdateTicketRequest(BaseModel):
    status: str | None = None
    priority: str | None = None
    category: str | None = None
    note: str = ""


class CreateReportDraftRequest(BaseModel):
    start_date: date
    end_date: date
    use_ai: bool = True


class UpdateReportRequest(BaseModel):
    final_markdown: str

