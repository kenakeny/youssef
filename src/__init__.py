"""FastAPI app factory: wires CORS, API routers, and the built Vite frontend."""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from src.config import Settings
from src.github import reset_cache as reset_github_cache
from src.routes import ROUTERS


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

    # Allow mounting a subset of routers (handy for focused tests or disabling GitHub offline).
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
        reset_github_cache()  # avoid leaking cached GitHub responses between test app instances
    app.state.module_names = [name for name, _ in selected]

    # When `frontend/dist` exists, serve the built SPA from the same server so deployment is one process.
    dist = settings.frontend_dist
    if dist.is_dir():
        root = dist.resolve()

        @app.get("/{full_path:path}", include_in_schema=False)
        def spa(full_path: str) -> FileResponse:
            # Unknown /api/* routes should return a real JSON 404 instead of index.html.
            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(404, "Not Found")
            candidate = (root / full_path).resolve()
            # Guard against path traversal (e.g. `/%2e%2e/secret`) before serving a static file.
            if candidate.is_file() and candidate.is_relative_to(root):
                return FileResponse(candidate)
            return FileResponse(root / "index.html")

    return app


app = create_app()
