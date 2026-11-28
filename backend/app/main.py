"""FastAPI app factory: wires CORS, enabled modules, and the static frontend."""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.core.config import Settings
from app.core.registry import discover_modules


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

    modules = discover_modules()
    wanted = settings.enabled_module_list
    if wanted is not None:
        unknown = set(wanted) - {m.name for m in modules}
        if unknown:
            raise ValueError(f"unknown module(s): {', '.join(sorted(unknown))}")
        modules = [m for m in modules if m.name in wanted]

    for m in modules:
        app.include_router(m.router, prefix=f"/api/{m.prefix}")
        if m.on_startup:
            m.on_startup(settings)
    app.state.module_names = [m.name for m in modules]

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
