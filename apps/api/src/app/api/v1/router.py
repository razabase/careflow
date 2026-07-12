"""Versioned public API composition."""

from fastapi import APIRouter

from app.api.v1.health import router as health_router
from app.modules.appointments.presentation.router import router as appointments_router

router = APIRouter()
router.include_router(health_router)
router.include_router(appointments_router)
