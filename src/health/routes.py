"""Health endpoint: GET /api/health."""

from fastapi import APIRouter, Request

health_router = APIRouter()


@health_router.get("")
def health(request: Request) -> dict:
    return {"status": "ok", "modules": request.app.state.module_names}
