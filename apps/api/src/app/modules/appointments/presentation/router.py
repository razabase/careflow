"""Tenant-scoped appointment list and booking endpoints."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Header, Query, status
from pydantic import BaseModel, Field, field_validator
from pymongo.errors import DuplicateKeyError

from app.modules.appointments.domain import AppointmentStatus
from app.modules.appointments.infrastructure.document import AppointmentDocument
from app.shared.errors import ConflictError

router = APIRouter(prefix="/appointments", tags=["appointments"])


class CreateAppointmentRequest(BaseModel):
    patient_name: str = Field(min_length=2, max_length=160)
    doctor_name: str = Field(min_length=2, max_length=160)
    branch_name: str = Field(default="Main branch", min_length=2, max_length=160)
    starts_at: datetime
    duration_minutes: int = Field(default=20, ge=10, le=240)

    @field_validator("starts_at")
    @classmethod
    def future_time(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            raise ValueError("starts_at must include a timezone")
        if value <= datetime.now(timezone.utc):
            raise ValueError("starts_at must be in the future")
        return value


class AppointmentResponse(BaseModel):
    id: str
    patient_name: str
    doctor_name: str
    branch_name: str
    starts_at: datetime
    ends_at: datetime
    status: AppointmentStatus


def response_from(document: AppointmentDocument) -> AppointmentResponse:
    return AppointmentResponse(
        id=str(document.id),
        patient_name=document.patient_name,
        doctor_name=document.doctor_name,
        branch_name=document.branch_name,
        starts_at=document.starts_at,
        ends_at=document.ends_at,
        status=document.status,
    )


@router.get("", response_model=list[AppointmentResponse])
async def list_appointments(
    x_tenant_id: str = Header(min_length=1),
    limit: int = Query(default=50, ge=1, le=100),
) -> list[AppointmentResponse]:
    documents = await AppointmentDocument.find(AppointmentDocument.tenant_id == x_tenant_id).sort(
        "+starts_at"
    ).limit(limit).to_list()
    return [response_from(document) for document in documents]


@router.post("", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
async def create_appointment(
    payload: CreateAppointmentRequest,
    x_tenant_id: str = Header(min_length=1),
) -> AppointmentResponse:
    document = AppointmentDocument(
        tenant_id=x_tenant_id,
        patient_name=payload.patient_name.strip(),
        doctor_name=payload.doctor_name.strip(),
        branch_name=payload.branch_name.strip(),
        starts_at=payload.starts_at,
        ends_at=payload.starts_at + timedelta(minutes=payload.duration_minutes),
    )
    try:
        await document.insert()
    except DuplicateKeyError as error:
        raise ConflictError(
            "appointment_slot_unavailable",
            "This doctor already has an appointment at the selected time.",
        ) from error
    return response_from(document)
