# Phase 4: Backend Foundation

## Delivered capabilities

- A Python 3.13 FastAPI project with locked compatibility ranges and development tooling.
- A composition root that owns application lifespan and adapter registration.
- Validated environment configuration with no default database or Redis endpoint that could accidentally target an unknown system.
- MongoDB and Redis connection managers that fail readiness checks when dependencies are unavailable.
- Versioned health endpoints: liveness does not depend on external services; readiness verifies both MongoDB and Redis.
- A correlation-ID middleware and a single structured error envelope for domain and validation errors.
- Trusted-host and restrictive CORS middleware configured from validated settings.
- Tenant domain types, a Beanie tenant document, its indexes, a repository port, infrastructure adapter, and an application service.
- Unit-test scaffolding for tenant domain behavior and API project-contract checks.

## Intentional boundary

This phase does not expose unauthenticated CRUD routes. Authentication is the next security boundary (Phase 6), and appointment mutations are introduced only with their full locking, idempotency, and state-machine model (Phase 7). The existing tenant code is a real bounded-context foundation, not a bypass around those requirements.

## Runtime guarantees

`Database.connect()` pings MongoDB before Beanie is initialized, so an instance cannot become ready before its document mappings are registered. `RedisClient.connect()` likewise pings Redis before the application finishes startup. The application closes clients during shutdown.

Every generated error response follows this shape:

```json
{
  "error": {
    "code": "machine_readable_code",
    "message": "Safe user-facing message.",
    "details": {},
    "correlation_id": "request-correlation-id"
  }
}
```

The correlation ID is also returned in `X-Correlation-ID`, allowing an operator to connect client reports to structured logs without logging protected health information.

## Verification

Source and test modules compile successfully using the available local Python parser. Full tests require Python 3.13 plus the dependencies declared in `apps/api/pyproject.toml`; the current workspace does not have those dependencies installed.
