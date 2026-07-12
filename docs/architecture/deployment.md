# Phase 10: Deployment

Docker Compose provides local MongoDB, Redis, API, and web service composition. Production deploys immutable API and web images separately. The API Kubernetes deployment uses non-root execution, read-only root filesystem, resource limits, and distinct liveness/readiness probes.

GitHub Actions gates web type/build validation and API lint/type/test validation. Secrets are injected from the deployment secret manager into Kubernetes secrets; image references are set by the release pipeline, never hardcoded as production credentials.

Before production enablement, configure Atlas backups/PITR, managed Redis, object storage, provider credentials, ingress/TLS, network policies, alert routing, and a tested rollback runbook.
