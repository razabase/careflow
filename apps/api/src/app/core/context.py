"""Request-scoped tenant and correlation context."""

from __future__ import annotations

from dataclasses import dataclass
from typing import FrozenSet, Optional

from bson import ObjectId

from app.shared.errors import DomainError


@dataclass(frozen=True, slots=True)
class TenantContext:
    tenant_id: ObjectId
    actor_id: ObjectId
    permission_keys: FrozenSet[str]
    branch_ids: FrozenSet[ObjectId]
    correlation_id: str

    def can_access_branch(self, branch_id: ObjectId) -> bool:
        return not self.branch_ids or branch_id in self.branch_ids

    def require_permission(self, permission_key: str) -> None:
        if permission_key not in self.permission_keys:
            raise DomainError(
                code="permission_denied",
                message="The current role does not permit this action.",
                status_code=403,
            )


def require_tenant_context(context: Optional[TenantContext]) -> TenantContext:
    """Reject unscoped access; authentication injects context in Phase 6."""
    if context is None:
        raise DomainError(
            code="tenant_context_required",
            message="A verified tenant context is required for this operation.",
            status_code=401,
        )
    return context
