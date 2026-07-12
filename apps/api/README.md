# API application

This is the FastAPI application for CareFlow. It implements the Phase 4 foundation: validated settings, controlled MongoDB/Redis lifecycle, structured errors, correlation IDs, health probes, and the initial tenant bounded context.

## Local setup

Use Python 3.13 or newer. Copy `.env.example` to `.env`, set local service endpoints, then install the development dependency group with your package manager. Start the application with:

```sh
uvicorn app.main:app --app-dir src --reload
```

The public foundation endpoints are:

- `GET /api/v1/health/live` — process liveness only.
- `GET /api/v1/health/ready` — MongoDB and Redis readiness.
- `GET /api/v1/docs` — OpenAPI documentation.

Tenant-scoped feature routes are added only after their authorization and domain invariants are implemented. No route handler may contain business logic or issue an unscoped tenant query.
