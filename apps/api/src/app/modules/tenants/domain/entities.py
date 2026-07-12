"""Framework-independent tenant domain types."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

from app.shared.errors import DomainError


class TenantType(str, Enum):
    CLINIC = "clinic"
    HOSPITAL = "hospital"
    ENTERPRISE = "enterprise"


class TenantStatus(str, Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    ARCHIVED = "archived"


@dataclass(frozen=True, slots=True)
class Tenant:
    tenant_id: str
    name: str
    slug: str
    tenant_type: TenantType
    status: TenantStatus

    def can_accept_requests(self) -> bool:
        return self.status == TenantStatus.ACTIVE

    def require_active(self) -> None:
        if not self.can_accept_requests():
            raise DomainError(
                code="tenant_inactive",
                message="This tenant is not active.",
                status_code=403,
            )
