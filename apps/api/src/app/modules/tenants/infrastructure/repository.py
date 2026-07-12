"""MongoDB implementation of the tenant repository port."""

from __future__ import annotations

from app.modules.tenants.application.repository import TenantRepository
from app.modules.tenants.domain.entities import Tenant
from app.modules.tenants.infrastructure.document import TenantDocument


class BeanieTenantRepository(TenantRepository):
    async def get_by_slug(self, slug: str) -> Tenant | None:
        document = await TenantDocument.find_one(TenantDocument.slug == slug.strip().lower())
        if document is None:
            return None
        return Tenant(
            tenant_id=str(document.id),
            name=document.name,
            slug=document.slug,
            tenant_type=document.tenant_type,
            status=document.status,
        )
