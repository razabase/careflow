"""Redis lifecycle management for locks, cache, and worker coordination."""

from __future__ import annotations

from redis.asyncio import Redis

from app.core.config import Settings


class RedisClient:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self.client: Redis | None = None

    async def connect(self) -> None:
        self.client = Redis.from_url(str(self._settings.redis_url), encoding="utf-8", decode_responses=True)
        await self.client.ping()

    async def ping(self) -> None:
        if self.client is None:
            raise RuntimeError("Redis client is not initialized")
        await self.client.ping()

    async def close(self) -> None:
        if self.client is not None:
            await self.client.aclose()
            self.client = None
