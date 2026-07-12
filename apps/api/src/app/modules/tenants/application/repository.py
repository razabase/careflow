"""Tenant persistence port."""

from __future__ import annotations

from abc import ABC, abstractmethod

from app.modules.tenants.domain.entities import Tenant


class TenantRepository(ABC):
    @abstractmethod
    async def get_by_slug(self, slug: str) -> Tenant | None:
        raise NotImplementedError
