"""Provider-neutral, append-only payment state machine."""

from __future__ import annotations

from dataclasses import dataclass, replace
from enum import Enum

from app.shared.errors import DomainError


class PaymentStatus(str, Enum):
    CREATED = "created"
    REQUIRES_ACTION = "requires_action"
    AUTHORIZED = "authorized"
    CAPTURED = "captured"
    FAILED = "failed"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"


@dataclass(frozen=True, slots=True)
class Money:
    amount_minor: int
    currency: str

    def __post_init__(self) -> None:
        if self.amount_minor <= 0 or len(self.currency) != 3:
            raise DomainError("invalid_money", "A positive amount and ISO currency are required.", 422)


@dataclass(frozen=True, slots=True)
class PaymentIntent:
    payment_intent_id: str
    tenant_id: str
    invoice_id: str
    amount: Money
    status: PaymentStatus
    version: int

    def transition(self, target: PaymentStatus) -> "PaymentIntent":
        permitted = {
            PaymentStatus.CREATED: {PaymentStatus.REQUIRES_ACTION, PaymentStatus.AUTHORIZED, PaymentStatus.FAILED, PaymentStatus.CANCELLED},
            PaymentStatus.REQUIRES_ACTION: {PaymentStatus.AUTHORIZED, PaymentStatus.FAILED, PaymentStatus.CANCELLED},
            PaymentStatus.AUTHORIZED: {PaymentStatus.CAPTURED, PaymentStatus.CANCELLED, PaymentStatus.FAILED},
            PaymentStatus.CAPTURED: {PaymentStatus.REFUNDED},
        }
        if target not in permitted.get(self.status, set()):
            raise DomainError("invalid_payment_transition", "This payment state transition is not allowed.", 409)
        return replace(self, status=target, version=self.version + 1)
