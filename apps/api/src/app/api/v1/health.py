"""Health endpoints used by load balancers and deployment systems."""

from __future__ import annotations

from fastapi import APIRouter, Request, Response, status
from pydantic import BaseModel

from app.core.health import HealthService

router = APIRouter(tags=["health"])


class LiveResponse(BaseModel):
    status: str


class ReadyResponse(BaseModel):
    status: str
    components: dict[str, str]


@router.get("/health/live", response_model=LiveResponse, include_in_schema=False)
async def liveness() -> LiveResponse:
    return LiveResponse(status="ok")


@router.get("/health/ready", response_model=ReadyResponse, include_in_schema=False)
async def readiness(request: Request, response: Response) -> ReadyResponse:
    health_service: HealthService = request.app.state.health_service
    readiness_result = await health_service.readiness()
    if not readiness_result.ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return ReadyResponse(
        status="ok" if readiness_result.ready else "degraded",
        components=readiness_result.components,
    )
