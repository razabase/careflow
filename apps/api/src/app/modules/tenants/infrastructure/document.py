"""Beanie persistence model for the tenant aggregate."""

from __future__ import annotations

from datetime import datetime, timezone

from beanie import Document, Indexed
from pydantic import Field, field_validator
from pymongo import ASCENDING, DESCENDING, IndexModel

from app.modules.tenants.domain.entities import TenantStatus, TenantType


class TenantDocument(Document):
    name: str = Field(min_length=1, max_length=160)
    slug: Indexed(str, unique=True) = Field(min_length=3, max_length=63)
    tenant_type: TenantType
    status: TenantStatus = TenantStatus.ACTIVE
    data_region: str = Field(min_length=2, max_length=32)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    version: int = Field(default=1, ge=1)

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not normalized.replace("-", "").isalnum() or normalized.startswith("-") or normalized.endswith("-"):
            raise ValueError("slug must be lowercase letters, numbers, and internal hyphens")
        return normalized

    class Settings:
        name = "tenants"
        indexes = [IndexModel([("status", ASCENDING), ("created_at", DESCENDING)])]
