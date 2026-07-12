# Phase 3: MongoDB Data Design

## 1. Data rules

MongoDB Atlas is the operational datastore. Beanie documents will implement these designs in Phase 4; this document is the authoritative contract for collection ownership and indexing.

Every tenant-scoped document contains:

```json
{
  "_id": "ObjectId",
  "tenant_id": "ObjectId",
  "created_at": "ISO-8601 UTC timestamp",
  "updated_at": "ISO-8601 UTC timestamp",
  "created_by": "ObjectId or service identity",
  "version": 1
}
```

- IDs are MongoDB `ObjectId`s at rest. APIs expose opaque string IDs.
- Timestamps are UTC and server-assigned. Client clocks never control state-transition time.
- `tenant_id` is required, immutable, and the leading field in tenant-scoped lookup and uniqueness indexes.
- Soft deletion is permitted only for non-clinical reference data, using `deleted_at` and `deleted_by`. Clinical, financial, payment, and audit documents are immutable; corrections are linked records.
- Foreign keys are application-enforced references. References are validated in the owning application service and never trusted merely because an ObjectId is well-formed.
- Denormalized display snapshots are allowed only when marked as a snapshot and do not replace the referenced source of truth.

All indexes below are declared explicitly by the owning document. Index usage is reviewed against production query telemetry; no index is added merely for theoretical access patterns.

## 2. Tenant and identity collections

| Collection | Key fields and validation | Indexes | Relationships |
|---|---|---|---|
| `tenants` | `name` (1–160), `slug` (lowercase DNS-safe), `type` enum (`clinic`, `hospital`, `enterprise`), `status`, `settings`, `data_region` | unique `{slug:1}`; `{status:1, created_at:-1}` | Root for all tenant-scoped data. |
| `tenant_memberships` | `tenant_id`, `user_id`, `role_ids`, `branch_ids`, `status`, `joined_at` | unique `{tenant_id:1,user_id:1}`; `{user_id:1,status:1}`; `{tenant_id:1,status:1}` | Links identities to one tenant and permitted branches. |
| `users` | global identity record: verified normalized `email` when present, verified E.164 `phone` when present, `display_name`, `status`, `auth_version` | sparse unique `{email:1}`; sparse unique `{phone:1}`; `{status:1,updated_at:-1}` | May have memberships across tenants; no tenant clinical data here. |
| `credentials` | `user_id`, Argon2id `password_hash`, `password_changed_at`, optional encrypted `totp_secret`, hashed recovery codes | unique `{user_id:1}` | One-to-one with user; never returned by application schemas. |
| `oauth_identities` | `user_id`, provider enum, provider subject, verified claims snapshot | unique `{provider:1,subject:1}`; `{user_id:1}` | Linked external identities. |
| `refresh_sessions` | `user_id`, hashed `token_id`, `family_id`, device metadata, `expires_at`, `revoked_at`, `replaced_by` | unique `{token_id:1}`; `{user_id:1,family_id:1}`; TTL `{expires_at:1}` | Rotating refresh session family; expiry cleanup only. |
| `verification_tokens` | `user_id`, purpose enum, hashed token/OTP, `expires_at`, `consumed_at`, attempt count | `{user_id:1,purpose:1,created_at:-1}`; TTL `{expires_at:1}` | Password reset, email verify, phone OTP; hash only. |
| `roles` | `tenant_id`, `name`, immutable `system_key` where built-in, `permission_keys` | unique `{tenant_id:1,name:1}`; partial unique `{tenant_id:1,system_key:1}` | Referenced by memberships. |

Global user identifiers are deliberately separate from tenant patient profiles. A user can be a patient in multiple tenants without enabling a tenant to discover records in another tenant.

## 3. Clinic directory and workforce

| Collection | Key fields and validation | Indexes | Relationships |
|---|---|---|---|
| `clinics` | `tenant_id`, `name`, address, contact, timezone, status | `{tenant_id:1,status:1,name:1}`; unique `{tenant_id:1,code:1}` | Tenant may contain several logical clinics. |
| `branches` | `tenant_id`, `clinic_id`, `name`, `code`, timezone, address, hours, status | unique `{tenant_id:1,code:1}`; `{tenant_id:1,clinic_id:1,status:1}` | A branch belongs to one clinic. |
| `doctor_profiles` | `tenant_id`, `user_id`, registration/license data, specialties, consultation modes, bio, status | unique `{tenant_id:1,user_id:1}`; `{tenant_id:1,status:1,specialty_ids:1}`; `{tenant_id:1,license_number:1}` | Identity is global; profile and license are tenant-local. |
| `staff_profiles` | `tenant_id`, `user_id`, employment role, branch assignments, status | unique `{tenant_id:1,user_id:1}`; `{tenant_id:1,branch_ids:1,status:1}` | Reception, lab, pharmacy, support and non-doctor staff. |
| `services_catalog` | `tenant_id`, `branch_ids`, `name`, duration minutes (positive), price money, mode, status | unique `{tenant_id:1,code:1}`; `{tenant_id:1,status:1,branch_ids:1}` | Referenced by appointments and invoices. |
| `availability_rules` | `tenant_id`, `doctor_id`, `branch_id`, weekday, local start/end, service constraints, effective range | `{tenant_id:1,doctor_id:1,branch_id:1,effective_from:1,effective_to:1}` | Recurring source of bookable inventory. |
| `doctor_leaves` | `tenant_id`, `doctor_id`, `branch_id`, start/end UTC, reason category, status | `{tenant_id:1,doctor_id:1,start_at:1,end_at:1}` | Blocks availability; approval history is appended. |

## 4. Patient and clinical-data collections

| Collection | Key fields and validation | Indexes | Relationships |
|---|---|---|---|
| `patients` | `tenant_id`, optional `user_id`, legal/preferred name, DOB, sex/gender fields as jurisdiction permits, contact, status, `patient_number` | unique `{tenant_id:1,patient_number:1}`; partial unique `{tenant_id:1,user_id:1}`; `{tenant_id:1,normalized_name:1,date_of_birth:1}`; `{tenant_id:1,phone:1}` | Tenant-local clinical identity. |
| `patient_relationships` | `tenant_id`, `guardian_patient_id`, `dependent_patient_id`, relationship, consent/status | unique `{tenant_id:1,guardian_patient_id:1,dependent_patient_id:1}` | Family/guardian access; authorization checks require active consent. |
| `medical_histories` | `tenant_id`, `patient_id`, structured allergies, conditions, surgeries, medications, source, `recorded_at` | `{tenant_id:1,patient_id:1,recorded_at:-1}` | Append-only clinical history versions. |
| `insurance_policies` | `tenant_id`, `patient_id`, encrypted policy/member details, payer, validity, status | `{tenant_id:1,patient_id:1,status:1}`; `{tenant_id:1,payer_code:1}` | Patient-owned coverage record. |
| `encounters` | `tenant_id`, `patient_id`, `appointment_id`, doctor, branch, status, clinical timestamps, diagnosis references | `{tenant_id:1,patient_id:1,started_at:-1}`; unique partial `{tenant_id:1,appointment_id:1}` for non-null appointment; `{tenant_id:1,doctor_id:1,started_at:-1}` | One encounter may originate from an appointment or walk-in. |
| `soap_notes` | `tenant_id`, `encounter_id`, author, subjective/objective/assessment/plan, signed state, amendment link | `{tenant_id:1,encounter_id:1,created_at:1}`; `{tenant_id:1,author_id:1,created_at:-1}` | Immutable once signed; amendment creates a new document. |
| `prescriptions` | `tenant_id`, `patient_id`, `encounter_id`, prescriber, ordered medicines, status, signed timestamp | `{tenant_id:1,patient_id:1,issued_at:-1}`; `{tenant_id:1,encounter_id:1}`; `{tenant_id:1,prescriber_id:1,issued_at:-1}` | Signed prescription cannot be edited; cancel/supersede is state-linked. |
| `lab_orders` | `tenant_id`, patient, encounter, ordering doctor, test items, status, external reference | unique partial `{tenant_id:1,external_reference:1}`; `{tenant_id:1,patient_id:1,ordered_at:-1}`; `{tenant_id:1,status:1,updated_at:-1}` | Lab workflow source. |
| `lab_reports` | `tenant_id`, order, patient, report file IDs, result summary, verification data, status | `{tenant_id:1,lab_order_id:1}`; `{tenant_id:1,patient_id:1,reported_at:-1}` | Result attachments are stored via `files`. |

Clinical documents hold only necessary immutable snapshots (for example prescriber name at signature). Search indexes must exclude sensitive free text unless the compliance-approved search policy permits it.

## 5. Appointment, queue, and realtime collections

| Collection | Key fields and validation | Indexes | Relationships |
|---|---|---|---|
| `appointments` | `tenant_id`, patient, doctor, branch, service, mode, `start_at`, `end_at`, status, source, version, idempotency reference | unique `{tenant_id:1,idempotency_key:1}`; `{tenant_id:1,doctor_id:1,start_at:1}`; `{tenant_id:1,patient_id:1,start_at:-1}`; `{tenant_id:1,branch_id:1,status:1,start_at:1}` | Authoritative appointment lifecycle. Time range and conflict rules are checked transactionally. |
| `appointment_holds` | tenant, doctor, branch, service, start/end, actor/session, `expires_at`, status | unique `{tenant_id:1,doctor_id:1,branch_id:1,start_at:1,end_at:1}`; TTL `{expires_at:1}` | Temporary reservation only; must be revalidated before confirmation. |
| `appointment_events` | tenant, appointment, prior/new status, actor, reason, occurred time, correlation ID | `{tenant_id:1,appointment_id:1,occurred_at:1}`; `{tenant_id:1,correlation_id:1}` | Append-only lifecycle timeline. |
| `waitlist_entries` | tenant, patient, preferred doctor/branch/service/windows, priority, status | `{tenant_id:1,status:1,priority:-1,created_at:1}`; `{tenant_id:1,patient_id:1,status:1}` | Match attempts are auditable events. |
| `queue_entries` | tenant, branch, appointment/patient, token sequence, queue state, check-in/call timestamps | unique `{tenant_id:1,branch_id:1,service_date:1,token_number:1}`; `{tenant_id:1,branch_id:1,status:1,priority:-1,checked_in_at:1}` | Live queue projection and source of patient flow. |
| `queue_events` | tenant, queue entry, action, actor, occurred time | `{tenant_id:1,queue_entry_id:1,occurred_at:1}` | Append-only queue timeline. |

`appointments` uses optimistic version checks plus a transactional conflict query. Redis locks reduce contention but do not replace these persisted invariants. The final implementation will use a canonical slot or occupancy representation if interval overlap queries require stronger database enforcement than a simple unique interval index can provide.

## 6. Billing, payments, and subscriptions

| Collection | Key fields and validation | Indexes | Relationships |
|---|---|---|---|
| `invoices` | tenant, patient, encounter/appointment, line items, subtotal/tax/total money, currency, status, immutable invoice number | unique `{tenant_id:1,invoice_number:1}`; `{tenant_id:1,patient_id:1,issued_at:-1}`; `{tenant_id:1,status:1,due_at:1}` | Financial source of truth; credited by linked credit note, not edited. |
| `payment_intents` | tenant, invoice, provider, provider intent ID, amount/currency, status, idempotency key, provider payload reference | unique `{tenant_id:1,idempotency_key:1}`; sparse unique `{provider:1,provider_intent_id:1}`; `{tenant_id:1,invoice_id:1,status:1}` | Provider-agnostic payment state machine. |
| `payment_transactions` | tenant, intent, provider event/transaction ID, amount, state transition, raw receipt file reference | unique `{provider:1,provider_transaction_id:1}`; `{tenant_id:1,payment_intent_id:1,occurred_at:1}` | Immutable transaction/event ledger. |
| `refunds` | tenant, payment intent, provider refund ID, amount, reason, status | sparse unique `{provider:1,provider_refund_id:1}`; `{tenant_id:1,payment_intent_id:1,created_at:-1}` | A refund cannot exceed captured, unrefunded amount. |
| `wallets` | tenant, patient, currency, available balance, version | unique `{tenant_id:1,patient_id:1,currency:1}` | Balance is a projection, updated only with ledger transaction. |
| `wallet_ledger_entries` | tenant, wallet, debit/credit, amount, reason, reference, idempotency key | unique `{tenant_id:1,idempotency_key:1}`; `{tenant_id:1,wallet_id:1,created_at:1}` | Append-only ledger. |
| `plans` | platform-scoped plan key, billing cadence, entitlements, version, active | unique `{plan_key:1,version:1}`; `{active:1,plan_key:1}` | Global catalogue. |
| `subscriptions` | tenant, plan/version, provider IDs, lifecycle state, seats, period start/end, cancellation data | unique `{tenant_id:1}`; sparse unique `{provider:1,provider_subscription_id:1}`; `{status:1,current_period_end:1}` | Current subscription state. |
| `usage_ledger_entries` | tenant, metric key, quantity, source, occurred time, idempotency key | unique `{tenant_id:1,idempotency_key:1}`; `{tenant_id:1,metric_key:1,occurred_at:1}` | Immutable source for AI/storage/seat billing. |
| `coupons` | platform or tenant scope, normalized code, validity, limits, discount rules | unique `{scope:1,code:1}`; `{active:1,valid_from:1,valid_until:1}` | Redemption is recorded separately. |
| `coupon_redemptions` | tenant, coupon, subscription/invoice, redeemed timestamp | unique `{tenant_id:1,coupon_id:1,redemption_scope_id:1}` | Enforces one redemption per configured scope. |

## 7. Files, notifications, AI, reporting, and audit

| Collection | Key fields and validation | Indexes | Relationships |
|---|---|---|---|
| `files` | tenant, object key, content type, byte size, checksum, malware status, classification, owner/reference list, retention date | unique `{tenant_id:1,object_key:1}`; `{tenant_id:1,reference_ids:1}`; TTL `{purge_after:1}` only for temporary/unreleased files | Metadata only; object key uses tenant prefix. |
| `notification_templates` | tenant or platform scope, channel, locale, version, approved body/variables, active | unique `{scope:1,tenant_id:1,key:1,locale:1,version:1}` | Template content and approval history. |
| `notification_deliveries` | tenant, recipient reference/address snapshot, channel, template, payload reference, status, provider ID, scheduled/sent time | `{tenant_id:1,status:1,scheduled_at:1}`; sparse unique `{provider:1,provider_message_id:1}`; `{tenant_id:1,correlation_id:1}` | Delivery intent, attempts, and provider result. |
| `notification_preferences` | tenant, patient/user, channel, category, consent, updated time | unique `{tenant_id:1,subject_type:1,subject_id:1,channel:1,category:1}` | Consent is checked before scheduling. |
| `knowledge_documents` | tenant, source file/reference, classification, access scope, version, ingestion status | `{tenant_id:1,status:1,updated_at:-1}`; `{tenant_id:1,source_id:1,version:1}` | RAG source metadata. |
| `knowledge_chunks` | tenant, document, chunk ordinal, text, embedding, embedding version, access scope | unique `{tenant_id:1,document_id:1,ordinal:1}`; Atlas vector index on `embedding`; filter indexes `{tenant_id:1,access_scope:1}` | Retrieval requires tenant and access-scope filters. |
| `ai_runs` | tenant, agent type, actor, input/output references, model/provider, status, token/credit use, trace/correlation IDs | `{tenant_id:1,actor_id:1,created_at:-1}`; `{tenant_id:1,status:1,created_at:-1}`; `{tenant_id:1,correlation_id:1}` | Governed agent run audit; sensitive prompts are minimized or separately encrypted. |
| `ai_tool_calls` | tenant, run, tool, sanitized input/output references, approval state, execution status | `{tenant_id:1,ai_run_id:1,created_at:1}`; `{tenant_id:1,status:1,created_at:-1}` | Tool action evidence and explicit approval link. |
| `outbox_events` | tenant, event ID/type/version, aggregate ID/type, payload, occurred time, published time, attempts | unique `{event_id:1}`; `{published_at:1,next_attempt_at:1}`; `{tenant_id:1,aggregate_id:1,occurred_at:1}` | Durable integration/event boundary. |
| `processed_events` | consumer name, event ID, processed time, result checksum | unique `{consumer:1,event_id:1}`; TTL `{expires_at:1}` based on replay policy | Consumer idempotency record. |
| `analytics_daily` | tenant, metric date, metric key, dimensions, value, computation version | unique `{tenant_id:1,metric_date:1,metric_key:1,dimension_hash:1}`; `{tenant_id:1,metric_date:-1,metric_key:1}` | Derived data, rebuildable from source/event history. |
| `report_runs` | tenant, report key, requested by, parameters hash, state, output file, expiry | `{tenant_id:1,requested_at:-1}`; `{tenant_id:1,status:1,requested_at:-1}`; TTL `{expires_at:1}` | Generated report lifecycle. |
| `audit_logs` | tenant, actor/impersonation, action, resource type/ID, outcome, timestamp, IP, user agent, correlation ID, immutable diff summary | `{tenant_id:1,occurred_at:-1}`; `{tenant_id:1,resource_type:1,resource_id:1,occurred_at:-1}`; `{tenant_id:1,actor_id:1,occurred_at:-1}`; `{correlation_id:1}` | Append-only security and compliance evidence. |
| `webhook_receipts` | provider, provider event ID, verified time, received time, payload file/hash, process status | unique `{provider:1,event_id:1}`; `{provider:1,status:1,received_at:1}` | Immutable verified inbound webhook receipt. |

## 8. Validation and lifecycle safeguards

- Pydantic and Beanie validation reject unknown state values, non-positive money amounts, invalid intervals, malformed enums, and references outside the tenant context.
- Monetary values are stored in integer minor units with ISO currency codes; floating-point money is prohibited.
- Phone values are normalized to E.164; email values are normalized before uniqueness checks.
- State changes use application-level state machines. MongoDB update filters include the expected current state and `version` to detect lost updates.
- TTL deletion is only for expressly disposable artifacts (verification tokens, sessions, temporary holds, replay dedupe records, temporary files/reports). TTL is never used for clinical, financial, payment, audit, or legal-retention records.
- Atlas Search and Vector Search indexes require equivalent tenant and access-scope filtering in every query path; search results are re-authorized before disclosure.

## 9. Example documents

### Tenant-scoped appointment

```json
{
  "_id": "66a0...",
  "tenant_id": "65b1...",
  "patient_id": "66b2...",
  "doctor_id": "66c3...",
  "branch_id": "66d4...",
  "service_id": "66e5...",
  "start_at": "2026-07-15T09:00:00Z",
  "end_at": "2026-07-15T09:20:00Z",
  "status": "confirmed",
  "mode": "in_person",
  "source": "patient_portal",
  "version": 3,
  "created_at": "2026-07-11T08:00:00Z",
  "updated_at": "2026-07-11T08:01:00Z"
}
```

### Durable event envelope

```json
{
  "event_id": "8e67a8d8-0c37-4b94-b0c7-3a696b083500",
  "tenant_id": "65b1...",
  "event_type": "appointment.confirmed",
  "event_version": 1,
  "aggregate_type": "appointment",
  "aggregate_id": "66a0...",
  "correlation_id": "fce597b4-4d6e-4b52-a5ce-93210adf0d61",
  "payload": {"appointment_id": "66a0..."},
  "occurred_at": "2026-07-11T08:01:00Z",
  "published_at": null,
  "attempts": 0
}
```

## 10. Phase 3 exit criteria

- Every operational collection has an owner, tenant scope, validation intent, relationships, and indexes.
- Uniqueness and TTL indexes are deliberately limited to their safe use cases.
- The appointment, financial, clinical, AI, and audit models preserve historical evidence.
- Phase 4 can implement typed documents and repositories without inventing persistence policy.
