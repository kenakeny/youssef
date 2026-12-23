# API contract (backend)

Base path `/api`. JSON everywhere. Errors use FastAPI's `{"detail": ...}` shape.

## Module system (the modularity rule)
- `app/core/registry.py` defines:
  ```python
  @dataclass
  class Module:
      name: str                 # "projects"
      router: APIRouter         # routes are relative; mounted at /api/<prefix>
      prefix: str               # "projects"
      on_startup: Callable[[Settings], None] | None = None   # e.g. create tables
  ```
- Every package `app/modules/<name>/` exports `module: Module` from its `__init__.py`.
- `create_app(settings=None)` discovers `app.modules.*` with `pkgutil`, keeps the ones named in
  `settings.enabled_modules` (default: all), mounts them, runs their `on_startup`. Adding a feature = adding a
  folder. Removing one = deleting the folder or dropping it from `ENABLED_MODULES`. `main.py` never imports a
  module by name.
- Modules never import each other. Shared code lives only in `app/core/`.
- Settings (`app/core/config.py`, pydantic-settings or plain env parsing), all env-overridable:
  `CONTENT_DIR` (default `<repo>/content`), `DATA_DIR` (default `<repo>/backend/data`),
  `ENABLED_MODULES` (comma list, default all), `GITHUB_TOKEN` (optional), `GITHUB_CACHE_SECONDS` (604800, 1 week),
  `ADMIN_TOKEN` (optional), `CONTACT_RATE_LIMIT` (5 per IP per hour), `CORS_ORIGINS` (`http://localhost:5173`),
  `FRONTEND_DIST` (default `<repo>/frontend/dist`).
- `app/core/content.py`: `load_yaml(content_dir, name) -> dict|list` reading `CONTENT_DIR/<name>.yaml`, cached by file mtime
  (edit the YAML, the next request sees it — no restart).
- `create_app` serves `FRONTEND_DIST` with an SPA fallback (unknown non-`/api` paths -> `index.html`) only if
  that folder exists.
- Run: `uvicorn app.main:app --reload` from `backend/`. `app = create_app()` at module level.

## Modules and endpoints

### health
`GET /api/health` -> `{"status": "ok", "modules": ["health", "profile", ...]}`

### profile  (from `content/profile.yaml`)
`GET /api/profile` -> `Profile`
```
Profile { name, title, tagline, about: str (markdown-ish plain text), location: str|null,
          email: str|null, links: [ {label, url, icon} ] }
```

### projects  (from `content/projects.yaml`)
`GET /api/projects` -> `[Project]`, featured first, then file order
`GET /api/projects/{id}` -> `Project` or 404
```
Project { id (slug), title, summary (1 line), description, stack: [str], repo_url: str|null,
          demo_url: str|null, featured: bool }
```

### skills  (from `content/skills.yaml`)
`GET /api/skills` -> `{ "stack": [ {category, items: [str]} ], "learning": [ {area, topics: [str]} ] }`

### experience  (from `content/experience.yaml`)
`GET /api/experience` -> `{ "jobs": [Job], "education": [Education] }`, jobs newest first (file order)
```
Job { id, company, role, location: str|null, start: "YYYY-MM", end: "YYYY-MM"|null (null = present),
      highlights: [str], stack: [str], project_id: str|null (links to a Project id) }
Education { school, degree, location: str|null, gpa: str|null, rank: str|null, end: "YYYY-MM",
            expected: bool, coursework: [str] }
```
YAML may write `start: 2026-07` unquoted; the loader must coerce dates to `"YYYY-MM"` strings.

### github
`GET /api/github/repos?limit=12` (1..50) -> `[Repo]` for `site.yaml: github_username`, non-fork, sorted by
`pushed_at` desc.
```
Repo { name, description: str|null, url, language: str|null, stars: int, pushed_at: ISO str, topics: [str] }
```
- Uses `httpx.AsyncClient` against `https://api.github.com/users/{u}/repos?per_page=100`;
  `Authorization: Bearer $GITHUB_TOKEN` if set.
- In-memory TTL cache (`GITHUB_CACHE_SECONDS`). On upstream failure: serve stale cache if any, else
  `503 {"detail": "GitHub is unavailable right now"}`.
- The fetcher is injectable (a dependency) so tests never hit the network.

### contact (DISABLED 2026-11-24)
The form endpoint was switched off; the site shows contact details from `/api/profile` instead.
The module lives in `backend/disabled/` and can be moved back into `app/modules/`.

## Tests
`backend/tests/`, pytest + FastAPI `TestClient`, a tmp `CONTENT_DIR`/`DATA_DIR` fixture via `create_app(settings)`.
At least: each endpoint happy path, project 404, github cache + stale + 503 with a fake fetcher, contact
validation 422, honeypot, rate limit 429, admin 404/401/200, module enable/disable via settings.
Run: `.venv\Scripts\python -m pytest` from `backend/`.
