# CareFlow System Architecture

## 1. Purpose and scope

CareFlow is a multi-tenant healthcare SaaS for clinics, multi-branch groups, hospitals, and enterprise networks. It supports patient-facing booking, clinical operations, billing, subscription management, notifications, and governed AI assistance.

The initial deployment model is a **modular monolith**: one independently deployable API application with explicit internal module boundaries. A module owns its domain logic, persistence access, events, and API contracts. Modules communicate through service interfaces and domain events—not direct database access. This keeps operational complexity appropriate for an early platform while preserving clean extraction paths to microservices.

### Architectural goals

- Strong tenant isolation for every request, record, event, cache key, file, and search result.
- Correct appointment inventory under concurrent booking traffic.
- Clinical-data safety, traceability, and least-privilege access.
- Auditable, idempotent integrations for payments and notifications.
- AI features that are useful but never silently execute irreversible clinical or financial actions.
- Horizontal API scaling, resilient background work, and observable failures.

### Explicit non-goals for the first release

- A single global patient identifier shared between unrelated tenants.
- Autonomous diagnosis, prescribing, payment refunds, or appointment mutation without a validated user or service action.
- Cross-tenant reporting or retrieval outside a super-admin support workflow with audited, time-limited elevation.

## 2. System context

```mermaid
flowchart LR
  Patient[Patient web/mobile] --> Edge[CDN + WAF + Nginx]
  Staff[Doctor / staff web] --> Edge
  Admin[Platform admin] --> Edge
  Edge --> Web[Next.js web application]
  Edge --> API[FastAPI modular monolith]
  Web --> API
  API --> Mongo[(MongoDB Atlas)]
  API --> Redis[(Redis)]
  API --> Queue[Celery workers]
  Queue --> Mongo
  Queue --> Providers[Email / SMS / WhatsApp / payment / storage]
  API --> Providers
  API --> AI[AI gateway + LangGraph]
  AI --> Vector[Atlas Vector Search]
  API <--> Realtime[WebSocket gateway]
```

The API is stateless. Long-running, retried, scheduled, and external-provider work runs through Celery. WebSocket connection state, rate limits, locks, and ephemeral presence live in Redis. MongoDB is the system of record.

## 3. Application boundaries

Each module exposes a small public application-service interface. Route handlers are adapters only: validate a request, resolve identity and tenant context, invoke an application service, and map a typed response or error.

| Domain module | Owns | Publishes | Depends on |
|---|---|---|---|
| Identity & access | users, credentials, sessions, roles, permissions | `user.*`, `role.*` | Tenant management |
| Tenant management | tenants, plans, memberships, tenant configuration | `tenant.*` | Subscription |
| Clinic directory | clinics, branches, doctor profiles, staff assignments | `clinic.*`, `doctor.*` | Tenant, Identity |
| Patient | patient profiles, family links, insurance, preferences | `patient.*` | Tenant, Identity |
| Appointment & calendar | availability, slots, holds, appointments, waitlist | `appointment.*`, `slot.*` | Directory, Patient, Notification |
| Queue | check-in, visit tokens, live waiting queue | `queue.*` | Appointment |
| Clinical records | encounters, SOAP notes, prescriptions, lab orders/reports | `record.*`, `prescription.*` | Patient, Directory, Files |
| Billing & payments | invoices, payment intents, refunds, receipts | `invoice.*`, `payment.*` | Appointment, Subscription |
| Subscription | plans, entitlements, usage meters, coupons | `subscription.*` | Tenant, Billing |
| Notifications | templates, delivery attempts, preferences | `notification.*` | Tenant |
| Files | file metadata, upload grants, retention | `file.*` | Tenant |
| AI | agent runs, tool policies, retrieval, evaluations | `ai.*` | Explicit service interfaces only |
| Analytics & reporting | derived aggregates, report definitions | `report.*` | Domain events |
| Audit | append-only audit records and support access trails | `audit.*` | All modules via shared audit port |

**Rule:** a repository is private to its module. For example, Billing cannot read an Appointment collection directly; it uses the appointment service interface or subscribes to an `appointment.confirmed` event.

## 4. Tenant isolation model

`tenant_id` is mandatory on every tenant-scoped document. It is not accepted as an authoritative client input: tenant context is resolved from the authenticated membership and the requested tenant/branch scope.

1. Authentication resolves the principal.
2. A tenant-context dependency validates an active membership, selected tenant, branch scope, role, and subscription entitlement.
3. Repositories receive `TenantContext` and add `tenant_id` to every query and write filter.
4. Compound unique indexes begin with `tenant_id` unless a global identity use case is explicitly approved.
5. Redis keys use `tenant:{tenant_id}:...`; object-storage paths use `tenants/{tenant_id}/...`; vector-search filters include `tenant_id`.
6. Domain events carry `tenant_id`, actor metadata, correlation ID, and causation ID.

Platform-level collections (for example plan catalogues and payment-provider configuration) are intentionally global and use an explicit `scope: platform` marker. Super-admin access is a separate authorization path and every lookup is audited.

## 5. Request, command, and event flows

### Synchronous command path

```mermaid
sequenceDiagram
  participant C as Client
  participant R as Route adapter
  participant A as Auth + tenant context
  participant S as Application service
  participant D as Domain model
  participant DB as MongoDB
  participant O as Outbox
  C->>R: typed API request + idempotency key
  R->>A: authenticate and authorize
  A-->>R: TenantContext
  R->>S: command + context
  S->>D: enforce business invariants
  D-->>S: state transition + domain events
  S->>DB: transactional persistence where supported
  S->>O: persist outbox events
  S-->>R: typed result
  R-->>C: response with correlation ID
```

### Asynchronous event path

An outbox dispatcher delivers persisted events to Celery after commit. Each consumer is idempotent using `event_id` and its own processing record. Failures retry with exponential backoff and transition to a dead-letter queue with alerting. This prevents a successful appointment from being lost when notification delivery fails.

## 6. Appointment consistency design

The appointment engine is the only owner of bookable inventory. Availability is derived from doctor schedules, branch hours, leave, service duration, existing appointments, and temporary holds.

- A booking request must include a server-issued slot version and an idempotency key.
- The service obtains a short Redis lock scoped to `tenant_id`, `doctor_id`, `branch_id`, and slot interval.
- It rechecks eligibility and conflicts inside the persistence transaction before creating the appointment.
- A temporary hold has an expiry and is protected by a TTL index; only a valid hold may become a paid confirmation when payment is required.
- A unique conflict index prevents duplicate active occupancy for a canonical doctor/branch/time interval. The exact index strategy is finalized in Phase 3 based on the chosen slot representation.
- Reschedule and cancellation are compensating state transitions; no historical appointment is overwritten.

Redis locking improves contention behavior but is never the final source of correctness. MongoDB validation and transactional conflict detection are authoritative.

## 7. Security architecture

### Identity and authorization

- Short-lived signed access tokens; rotating, hashed refresh-token families with reuse detection and session revocation.
- OAuth/OIDC providers (Google and Apple) are linked only after verified subject and email policies are satisfied.
- Passwords use Argon2id; reset and verification tokens are single-use, hashed, and TTL-bound.
- MFA uses TOTP with encrypted secret material and recovery codes stored only as hashes.
- RBAC uses tenant roles plus granular permissions. Authorization evaluates tenant membership, branch assignment, record relationship, and action policy.
- Service-to-service and worker actions use scoped service identities, never end-user tokens.

### Data protection

- TLS everywhere; HSTS and secure headers at the edge.
- Field-level encryption for particularly sensitive values, with envelope encryption and managed key rotation.
- Signed, short-lived upload/download grants; uploaded content is malware-scanned before release.
- Secrets come from deployment secret stores; no keys are committed or returned in application logs.
- Input schemas reject unknown and unsafe fields, all output schemas are allow-listed, and logs redact credentials and protected health information.
- Audit logging is append-only and records actor, tenant, action, target, timestamp, request correlation, source IP, and outcome.

Compliance obligations vary by jurisdiction. Before handling real protected health data, the launch process must complete a legal/compliance review, data-processing agreements, retention policy, incident response plan, and provider configuration appropriate to the target region.

## 8. AI architecture and safety boundary

All model access passes through the AI module's provider gateway. It normalizes provider configuration, retries, token/credit accounting, data minimization, and telemetry. Provider selection is configuration-driven per tenant only when the tenant plan permits it.

LangGraph workflows implement the Patient, Doctor, Reception, Billing, Analytics, Support, and Admin agents. An agent may call only tools explicitly allowed by its policy. Tools execute through typed application-service commands and perform the same tenant, permission, validation, idempotency, and audit checks as REST requests.

| Action category | Agent behavior |
|---|---|
| Read-only lookup or grounded answer | May execute if role and retrieval policy allow it. |
| Appointment mutation | Requires explicit user confirmation; tool command is idempotent. |
| Billing, refund, prescription, or clinical record mutation | Requires human confirmation and policy authorization; AI result is a draft unless a permitted user finalizes it. |
| Diagnosis or treatment recommendation | Present as assistive information with provenance and clinical-review workflow; never autonomous. |

RAG ingestion chunks and embeds only tenant-authorized material. Every vector document stores `tenant_id`, source ID, classification, access scope, retention metadata, and embedding version. Retrieval always filters by tenant and subject-level permissions before model context is assembled.

## 9. Data, integration, and reliability principles

- MongoDB Atlas runs as a replica set with point-in-time recovery, encrypted backups, multi-zone availability, and tested restore procedures.
- Every external webhook is signature-verified, timestamp-tolerant, deduplicated, stored as an immutable receipt, and processed asynchronously.
- Payment provider events are mapped to a provider-agnostic payment state machine; provider retries never create duplicate invoices or charges.
- Notifications are persisted as delivery intents before provider submission and use per-channel consent/preferences.
- Files are metadata-first: the database stores ownership and status; object storage holds encrypted content under tenant-prefixed keys.
- Read-heavy analytics is built from domain events into derived collections. Operational write paths do not synchronously calculate dashboards.

## 10. Observability and operations

Every request, worker job, websocket action, and agent run receives a correlation ID. Structured logs, traces, and metrics include module, tenant (where policy permits), operation, latency, and outcome—but never raw health data or secrets.

Required operational endpoints and signals:

- Liveness, readiness, and dependency health checks.
- API latency/error rate, database pool saturation, lock contention, queue depth, retry/DLQ volume, websocket connection count, and provider failure rate.
- Security signals for authentication failures, refresh-token reuse, privilege elevation, unusual export activity, and webhook verification failures.
- SLOs defined before production launch, with alert thresholds, owner, runbook, and escalation policy.

## 11. Deployment topology

Local development uses Docker Compose for the API, worker, scheduler, MongoDB-compatible development database, Redis, and web app. Production separates web, API, workers, scheduler, Redis, MongoDB Atlas, object storage, and managed observability.

Kubernetes readiness means stateless API/worker containers, configuration via environment/secret injection, health probes, horizontal pod autoscaling, network policies, and separate worker queues by workload class (`critical`, `notifications`, `reports`, `ai`). Database migrations and index creation run as controlled release jobs, not application startup side effects.

CI gates every change with formatting, static typing, unit tests, API/integration tests, dependency and secret scanning, image scanning, and migration/index validation. Deployment uses immutable image tags, staged environments, rollback instructions, and post-deploy health verification.

## 12. Architecture decisions to carry into implementation

1. **Modular monolith first.** No module accesses another module's repository or collection directly.
2. **Tenant context is required.** No tenant-scoped repository method accepts an unscoped query.
3. **Outbox for side effects.** External communication starts only after durable commit.
4. **AI invokes governed tools.** It does not bypass application services or authorization.
5. **Append history; do not overwrite clinical and financial facts.** Corrections are new, linked records.
6. **Idempotency is a first-class contract.** It applies to booking, payment commands, webhook processing, and background consumers.
7. **Observability is part of every interface.** Correlation, auditability, and redaction are implementation requirements, not a later add-on.

## 13. Phase 1 exit criteria

- Module ownership and cross-module interaction rules are defined.
- Tenant isolation, appointment consistency, AI tool safety, and integration reliability have explicit designs.
- The next phase can create repository boundaries without inventing product architecture.

Phase 2 will translate these boundaries into the production repository structure, environment contracts, compose topology, and CI skeleton. Phase 3 will define collections, indexes, validation, and example documents.
