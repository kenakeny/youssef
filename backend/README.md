# Portfolio backend

FastAPI app. Content comes from `../content/*.yaml` (edit a file, the next request sees it). API contract:
[`docs/contracts/api.md`](../docs/contracts/api.md).

## Run

```
cd backend
.venv\Scripts\python -m uvicorn app.main:app --reload
```

API on http://localhost:8000/api. In dev the frontend (Vite, :5173) proxies `/api` here. If `frontend/dist` exists
it is served too, with an SPA fallback to `index.html`.

## Test

```
.venv\Scripts\python -m pytest -q
```

No network: GitHub is faked, content and SQLite use tmp dirs.

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `CONTENT_DIR` | `<repo>/content` | where the YAML files live |
| `DATA_DIR` | `<repo>/backend/data` | SQLite location (`contact.db`) |
| `FRONTEND_DIST` | `<repo>/frontend/dist` | built frontend; served only if the folder exists |
| `ENABLED_MODULES` | *(empty = all)* | comma list, e.g. `health,projects`; unknown names fail at startup |
| `CORS_ORIGINS` | `http://localhost:5173` | comma list of allowed origins |
| `GITHUB_TOKEN` | *(none)* | optional, raises GitHub rate limits |
| `GITHUB_CACHE_SECONDS` | `600` | TTL of the in-memory repo cache |
| `ADMIN_TOKEN` | *(none)* | enables `GET /api/contact/messages` via `X-Admin-Token` |
| `CONTACT_RATE_LIMIT` | `5` | contact POSTs per IP per hour |

## Add a module

1. Create `app/modules/<name>/` (a package).
2. Put an `APIRouter` in `router.py`; import only from `app.core`, never from another module.
3. In `__init__.py` export `module = Module(name="<name>", router=router, prefix="<name>")`.
4. Optional: pass `on_startup=fn(settings)` for tables/caches; read settings in routes via `Depends(get_settings)`.
5. Add `tests/test_<name>.py`. It is discovered automatically; delete the folder or drop it from `ENABLED_MODULES` to remove it.
