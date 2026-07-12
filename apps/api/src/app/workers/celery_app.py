"""Celery transport configuration; tasks remain module-owned."""

from celery import Celery

from app.core.config import get_settings

settings = get_settings()
celery_app = Celery("careflow", broker=str(settings.redis_url), backend=str(settings.redis_url))
celery_app.conf.update(
    task_default_queue="critical",
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
)
