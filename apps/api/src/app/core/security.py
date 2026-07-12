"""Cryptographic operations kept outside route handlers."""

from __future__ import annotations

import hashlib
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from app.core.config import Settings
from app.shared.errors import DomainError

_password_hash = PasswordHash.recommended()


def hash_secret(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


class PasswordService:
    def hash(self, password: str) -> str:
        if len(password) < 12:
            raise DomainError("weak_password", "Passwords must be at least 12 characters long.", 422)
        return _password_hash.hash(password)

    def verify(self, password: str, password_hash: str) -> bool:
        return _password_hash.verify(password, password_hash)


@dataclass(frozen=True, slots=True)
class IssuedTokenPair:
    access_token: str
    refresh_token: str
    refresh_token_hash: str
    refresh_expires_at: datetime


class TokenService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def issue_pair(
        self,
        *,
        user_id: str,
        tenant_id: str,
        permissions: frozenset[str],
        branch_ids: frozenset[str],
        auth_version: int,
    ) -> IssuedTokenPair:
        now = datetime.now(timezone.utc)
        access_expiry = now + timedelta(minutes=self._settings.access_token_minutes)
        claims: dict[str, Any] = {
            "sub": user_id,
            "tenant_id": tenant_id,
            "permissions": sorted(permissions),
            "branch_ids": sorted(branch_ids),
            "auth_version": auth_version,
            "iss": self._settings.jwt_issuer,
            "aud": self._settings.jwt_audience,
            "iat": now,
            "exp": access_expiry,
            "jti": str(uuid4()),
            "typ": "access",
        }
        access_token = jwt.encode(claims, self._settings.jwt_signing_key, algorithm="HS256")
        refresh_token = secrets.token_urlsafe(48)
        refresh_expires_at = now + timedelta(days=self._settings.refresh_token_days)
        return IssuedTokenPair(access_token, refresh_token, hash_secret(refresh_token), refresh_expires_at)

    def decode_access_token(self, token: str) -> dict[str, Any]:
        try:
            claims = jwt.decode(
                token,
                self._settings.jwt_signing_key,
                algorithms=["HS256"],
                audience=self._settings.jwt_audience,
                issuer=self._settings.jwt_issuer,
                options={"require": ["sub", "tenant_id", "exp", "iat", "jti", "typ"]},
            )
        except jwt.PyJWTError as error:
            raise DomainError("invalid_access_token", "The access token is invalid or expired.", 401) from error
        if claims.get("typ") != "access":
            raise DomainError("invalid_access_token", "The access token is invalid.", 401)
        return claims
