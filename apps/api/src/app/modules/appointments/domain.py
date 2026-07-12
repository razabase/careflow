"""Appointment state machine; persistence and locks are infrastructure concerns."""

from __future__ import annotations

from dataclasses import dataclass, replace
from datetime import datetime
from enum import Enum

from app.shared.errors import DomainError


class AppointmentStatus(str, Enum):
    PENDING_PAYMENT = "pending_payment"
    CONFIRMED = "confirmed"
    CHECKED_IN = "checked_in"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


@dataclass(frozen=True, slots=True)
class Appointment:
    appointment_id: str
    tenant_id: str
    patient_id: str
    doctor_id: str
    branch_id: str
    starts_at: datetime
    ends_at: datetime
    status: AppointmentStatus
    version: int

    def transition(self, target: AppointmentStatus) -> "Appointment":
        permitted = {
            AppointmentStatus.PENDING_PAYMENT: {AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED},
            AppointmentStatus.CONFIRMED: {AppointmentStatus.CHECKED_IN, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW},
            AppointmentStatus.CHECKED_IN: {AppointmentStatus.IN_PROGRESS, AppointmentStatus.CANCELLED},
            AppointmentStatus.IN_PROGRESS: {AppointmentStatus.COMPLETED},
        }
        if target not in permitted.get(self.status, set()):
            raise DomainError("invalid_appointment_transition", "This appointment state transition is not allowed.", 409)
        return replace(self, status=target, version=self.version + 1)
