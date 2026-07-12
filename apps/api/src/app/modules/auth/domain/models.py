"""Framework-independent authorization types."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class UserStatus(str, Enum):
    ACTIVE = "active"
    INVITED = "invited"
    SUSPENDED = "suspended"


class MembershipStatus(str, Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"


@dataclass(frozen=True, slots=True)
class AuthenticatedMembership:
    user_id: str
    tenant_id: str
    permission_keys: frozenset[str]
    branch_ids: frozenset[str]
    auth_version: int
