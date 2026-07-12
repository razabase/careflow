# Background worker

The Celery worker and scheduler will live here. Tasks invoke public application commands and are idempotent; they never write another module's collections directly.
