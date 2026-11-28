# Portfolio — spec

A personal portfolio that is a small **top-down pixel-art town**. The visitor walks a character around;
each building is a section of the portfolio. It must be fully usable with **either** a PlayStation
controller (browser Gamepad API, "standard" mapping) **or** keyboard + mouse, and switch between them live.

Owner: Youssef Kenawy (GitHub `kenakeny`). All personal content lives in `content/*.yaml`, never in code.

## Stack
- **Backend**: Python 3.10+, FastAPI, Pydantic v2, PyYAML, httpx, SQLite (stdlib `sqlite3`). Very modular:
  every feature is a self-contained package under `backend/app/modules/` (see `contracts/api.md`).
- **Frontend**: React 18 + Vite (plain JavaScript, ES modules, no TypeScript). Canvas 2D for the world.
  No image assets: all sprites/tiles are drawn procedurally in code (pixel-art look, `imageSmoothingEnabled = false`).
- Dev: Vite on :5173 proxies `/api` to FastAPI on :8000. Prod: FastAPI serves `frontend/dist` at `/`.

## Layout
```
content/            profile.yaml, experience.yaml, projects.yaml, skills.yaml, site.yaml   (the only place to edit content)
backend/
  app/main.py       create_app(): loads settings, mounts every enabled module, serves frontend/dist
  app/core/         config.py (settings), content.py (YAML loader), db.py (sqlite helper), registry.py
  app/modules/<m>/  __init__.py exports `module: Module`; router.py, schemas.py, service.py as needed
  tests/            pytest, one test file per module
frontend/src/
  input/            device-agnostic input layer   (contracts/input.md)
  world/            pixel town engine             (contracts/world.md)
  ui/               HUD, overlays, focus navigation (contracts/ui.md)
  api/client.js     fetch wrappers for every endpoint in contracts/api.md
  sections.js       SECTION ids shared by world and ui
  App.jsx           wires input + world + ui
```

## Shared section ids (`frontend/src/sections.js`)
`about` · `experience` · `projects` · `skills` · `github` · `contact`
Each maps to one building in the town and one overlay panel.

## Contracts
- `docs/contracts/api.md`   — HTTP API + backend module system
- `docs/contracts/input.md` — input actions, bindings, JS API
- `docs/contracts/world.md` — town engine API, map, rendering rules
- `docs/contracts/ui.md`    — overlays, focus navigation, HUD

Modules must only talk to each other through these contracts. If a contract is wrong or missing something,
change the contract doc in the same change and say so.
