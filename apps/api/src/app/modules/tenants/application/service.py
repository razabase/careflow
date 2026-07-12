"""Tenant lookup use cases."""

from __future__ import annotations

from app.modules.tenants.application.repository import TenantRepository
from app.modules.tenants.domain.entities import Tenant
from app.shared.errors import NotFoundError


class TenantService:
    def __init__(self, repository: TenantRepository) -> None:
        self._repository = repository

    async def get_active_tenant_by_slug(self, slug: str) -> Tenant:
        tenant = await self._repository.get_by_slug(slug)
        if tenant is None:
            raise NotFoundError("tenant_not_found", "The tenant does not exist.")
        tenant.require_active()
        return tenant
