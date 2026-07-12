# Phase 6: Authentication and Authorization

## Implemented security primitives

- Passwords are hashed with the recommended Argon2id profile through `pwdlib`; plaintext passwords are never persisted or logged.
- Access tokens are signed JWTs with issuer, audience, expiry, issued-at, token ID, subject, tenant, permissions, branch scope, and authentication-version claims.
- Refresh tokens are high-entropy opaque secrets. Only their SHA-256 digest belongs in the persistence model; rotation creates a new token family member and reuse revokes the family.
- `TenantContext` is immutable and carries an authorized actor, tenant, permission set, branch scope, and request correlation ID.
- Permission checks occur within application services. A route cannot make an authorization decision from an arbitrary client-supplied tenant ID.

## Required provider configuration

Google and Apple OAuth are configured only with verified production client credentials, redirect URIs, and key rotation policy. SMS OTP, email verification, and MFA delivery are similarly provider-backed. No development fallback can impersonate a user or bypass verification.

## Authorization rules

1. A token identifies a user, not a tenant-wide entitlement.
2. Each request validates active membership, current authentication version, requested tenant, role permissions, and branch scope before constructing `TenantContext`.
3. Permission claims reduce database lookups but never replace server-side revocation checks for sensitive mutations.
4. Session revocation increments the user's authentication version and revokes the refresh-token family.
5. Super-admin support access is time-bound, reason-coded, and separately audited; it cannot be represented by an ordinary clinic role.

The executable primitives live in `apps/api/src/app/core/security.py` and `apps/api/src/app/modules/auth`.
