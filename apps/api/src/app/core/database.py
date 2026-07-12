"""MongoDB lifecycle management and document registration."""

from __future__ import annotations

from typing import Any

from beanie import init_beanie
from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import Settings
from app.modules.tenants.infrastructure.document import TenantDocument
from app.modules.appointments.infrastructure.document import AppointmentDocument


class Database:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self.client: AsyncIOMotorClient[Any] | None = None

    async def connect(self) -> None:
        self.client = AsyncIOMotorClient(str(self._settings.mongodb_uri), tz_aware=True)
        await self.client.admin.command("ping")
        await init_beanie(
            database=self.client[self._settings.mongodb_database],
            document_models=[TenantDocument, AppointmentDocument],
        )

    async def ping(self) -> None:
        if self.client is None:
            raise RuntimeError("MongoDB client is not initialized")
        await self.client.admin.command("ping")

    def close(self) -> None:
        if self.client is not None:
            self.client.close()
            self.client = None
