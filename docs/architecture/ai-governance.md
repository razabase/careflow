# Phase 9: AI Governance

All providers are accessed behind the AI module. LangGraph workflows are responsible for orchestration only; tool calls invoke typed application services and re-run tenant, permission, branch, idempotency, audit, and approval checks.

Read tools may execute only after retrieval access checks. Appointment mutations require explicit user confirmation. Prescription and financial actions require an authorized human to review and confirm; model output remains a draft until that action occurs. Unknown tools are denied by default.

RAG chunks are tenant-filtered and permission-filtered before a prompt is assembled. Model/provider telemetry records token and credit usage, correlation ID, policy result, and references—not raw protected-health payloads.
