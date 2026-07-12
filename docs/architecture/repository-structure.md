# Phase 2: Repository Structure

## Repository model

CareFlow uses a small monorepo. It keeps deployable applications separate while allowing the API contract and configuration policy to evolve in one reviewable change.

```text
careflow/
├── apps/
│   ├── api/                    FastAPI modular monolith
│   └── web/                    Next.js application
├── services/
│   └── worker/                 Celery worker and scheduler deployment
├── packages/
│   ├── contracts/              Versioned OpenAPI snapshots and event contracts
│   └── config/                 Shared non-secret configuration schemas
├── infra/
│   ├── docker/                 Local and production container definitions
│   ├── kubernetes/             Workload, ingress, policy, and job manifests
│   ├── nginx/                  Edge routing and security configuration
│   └── github/                 CI workflow support files
├── docs/
│   ├── architecture/           System architecture and decisions
│   ├── adr/                    Immutable architecture decision records
│   ├── api/                    API lifecycle and integration guidance
│   └── runbooks/               Operational procedures
└── tests/                      Cross-application integration and end-to-end tests
```

The repository does not contain production secrets, generated client artifacts, personal environment files, mutable runtime state, or database backups.

## API application layout

```text
apps/api/
└── src/app/
    ├── api/v1/                 HTTP and WebSocket adapters only
    ├── core/                   Settings, security primitives, logging, DB and Redis lifecycle
    ├── modules/                Bounded contexts
    └── shared/                 Minimal cross-cutting abstractions and typed errors
```

Every module under `modules/` uses the same internal shape when that concern exists:

```text
<module>/
├── domain/                     Entities, value objects, domain services, domain events
├── application/                Commands, queries, use cases, ports
├── infrastructure/             Beanie documents, repository implementations, provider adapters
├── presentation/               Route registration and request/response schemas
└── tests/                      Unit and module-integration tests
```

The initial module directories are: `identity`, `tenants`, `clinics`, `patients`, `appointments`, `queue`, `clinical_records`, `billing`, `subscriptions`, `notifications`, `files`, `ai`, `analytics`, and `audit`.

`core/` may provide technical capabilities such as database lifecycle, JWT verification, settings loading, structured logging, rate limiting, and transaction helpers. It must not accumulate business rules. `shared/` is deliberately narrow: an abstraction belongs there only if it has at least two independent module consumers and no domain ownership.

## Web application layout

```text
apps/web/src/
├── app/                        App Router routes, layouts, route-level loading/error boundaries
├── components/                 Accessible design-system components and composable UI primitives
├── features/                   Domain-oriented screens, forms, queries, and feature components
├── lib/                        API client, validation adapters, formatting, and browser-safe utilities
└── stores/                     Small client-only Zustand stores; server data remains in TanStack Query
```

Routes compose features. They do not contain business rules or duplicate API authorization decisions. The web application treats API response schemas as the source of truth, never a locally guessed model.

## Worker layout

`services/worker` is a separately deployable process that imports only public application commands and event handlers from the API package. It must not import route adapters or bypass modules to write database documents. Queues are separated by workload criticality: `critical`, `notifications`, `reports`, and `ai`.

## Contracts and configuration

`packages/contracts` stores versioned, reviewed interface definitions:

- OpenAPI snapshots emitted by the API release process.
- Domain-event envelopes and compatibility notes.
- Webhook payload contract fixtures with sensitive data removed.

`packages/config` holds typed non-secret configuration specifications and environment examples. Secret values are injected only by the runtime secret provider. A configuration key must be documented with owner, environment scope, validation rule, and whether changing it requires a restart.

## Dependency rules

```mermaid
flowchart TB
  Web[apps/web] --> Contracts[packages/contracts]
  APIAdapter[api adapters] --> App[application layer]
  App --> Domain[domain layer]
  Infra[infrastructure layer] --> App
  Infra --> Domain
  Worker[services/worker] --> App
  Worker --> Contracts
  APIAdapter --> Contracts
```

- Domain code imports neither FastAPI, Beanie, Celery, LangChain, nor provider SDKs.
- Application code depends on ports, not concrete repositories or third-party SDKs.
- Infrastructure implements ports and is wired at the composition root.
- A module can depend only on another module's public application interface and published event contracts.
- `packages/contracts` has no dependency on deployable applications.

## Delivery ownership

| Area | Deployment unit | Primary validation |
|---|---|---|
| `apps/api` | API container | type checks, unit/API/integration tests, OpenAPI validation |
| `apps/web` | Next.js container | lint, type checks, component and browser tests |
| `services/worker` | worker/scheduler containers | task, retry, and idempotency integration tests |
| `packages/contracts` | release input | backward-compatibility validation |
| `infra` | controlled deployment change | manifest validation, image scan, staged health check |

## Phase 2 exit criteria

- Repository boundaries mirror the approved modular-monolith architecture.
- Backend, frontend, worker, contracts, infrastructure, documentation, and cross-app tests have an unambiguous home.
- Import/dependency rules prevent route, worker, and module leakage before implementation starts.
- Secret and generated-file exclusions are in place.

Phase 3 will define the MongoDB collections, ownership, document validation, relationships, and index strategy.
