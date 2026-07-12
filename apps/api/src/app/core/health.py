"""Dependency health checks with intentionally small, safe responses."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass

from app.core.database import Database
from app.core.redis import RedisClient


@dataclass(frozen=True, slots=True)
class Readiness:
    ready: bool
    components: dict[str, str]


class HealthService:
    def __init__(self, database: Database, redis: RedisClient) -> None:
        self._database = database
        self._redis = redis

    async def readiness(self) -> Readiness:
        results = await asyncio.gather(self._database.ping(), self._redis.ping(), return_exceptions=True)
        components = {
            "mongodb": "ok" if not isinstance(results[0], BaseException) else "unavailable",
            "redis": "ok" if not isinstance(results[1], BaseException) else "unavailable",
        }
        return Readiness(ready=all(value == "ok" for value in components.values()), components=components)
