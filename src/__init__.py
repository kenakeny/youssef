"""FastAPI app factory: wires CORS, API routers, and the static frontend."""

from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from src.config import Settings
from src.experience.routes import experience_router
from src.github.routes import github_router
from src.github.service import reset_cache as reset_github_cache
from src.health.routes import health_router
from src.profile.routes import profile_router
from src.projects.routes import projects_router
from src.skills.routes import skills_router

ROUTERS: dict[str, APIRouter] = {
    "experience": experience_router,
    "github": github_router,
    "health": health_router,
    "profile": profile_router,
    "projects": projects_router,
    "skills": skills_router,
}


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    app = FastAPI(title="Portfolio API")
    app.state.settings = settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    wanted = settings.enabled_module_list
    if wanted is not None:
        unknown = set(wanted) - set(ROUTERS)
        if unknown:
            raise ValueError(f"unknown module(s): {', '.join(sorted(unknown))}")
        selected = [(name, ROUTERS[name]) for name in ROUTERS if name in wanted]
    else:
        selected = list(ROUTERS.items())

    for name, router in selected:
        app.include_router(router, prefix=f"/api/{name}", tags=[name.capitalize()])
    if any(name == "github" for name, _ in selected):
        reset_github_cache()
    app.state.module_names = [name for name, _ in selected]

    dist = settings.frontend_dist
    if dist.is_dir():
        root = dist.resolve()

        @app.get("/{full_path:path}", include_in_schema=False)
        def spa(full_path: str) -> FileResponse:
            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(404, "Not Found")
            candidate = (root / full_path).resolve()
            if candidate.is_file() and candidate.is_relative_to(root):
                return FileResponse(candidate)
            return FileResponse(root / "index.html")

    return app


app = create_app()
