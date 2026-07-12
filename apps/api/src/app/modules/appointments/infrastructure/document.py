"""Beanie document for the initial appointment booking flow."""

from __future__ import annotations

from datetime import datetime, timezone

from beanie import Document
from pydantic import Field
from pymongo import ASCENDING, DESCENDING, IndexModel

from app.modules.appointments.domain import AppointmentStatus


class AppointmentDocument(Document):
    tenant_id: str = Field(min_length=1, max_length=128)
    patient_name: str = Field(min_length=2, max_length=160)
    doctor_name: str = Field(min_length=2, max_length=160)
    branch_name: str = Field(default="Main branch", min_length=2, max_length=160)
    starts_at: datetime
    ends_at: datetime
    status: AppointmentStatus = AppointmentStatus.CONFIRMED
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    version: int = Field(default=1, ge=1)

    class Settings:
        name = "appointments"
        indexes = [
            IndexModel(
                [("tenant_id", ASCENDING), ("doctor_name", ASCENDING), ("starts_at", ASCENDING)],
                unique=True,
                name="unique_doctor_start_per_tenant",
            ),
            IndexModel(
                [("tenant_id", ASCENDING), ("starts_at", DESCENDING)],
                name="tenant_appointments_by_time",
            ),
        ]
