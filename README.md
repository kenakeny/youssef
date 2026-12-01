# Youssef Kenawy — portfolio town

A personal portfolio you walk through: a top-down pixel-art town where every building is a section
(About, Experience, Projects, Skills, GitHub, Contact). Works with a PlayStation controller, keyboard, or mouse.

## Run (dev)
```powershell
# backend (FastAPI on :8000)
.venv\Scripts\python -m uvicorn src:app --reload --port 8000
# or: fastapi dev
# frontend (Vite on :5173, proxies /api to :8000)
cd frontend; npm run dev
```
Open http://localhost:5173. First-time setup: `py -3 -m venv .venv`,
`.venv\Scripts\python -m pip install -r requirements.txt`, `cd frontend; npm install`.

## Run (single server) / Deploy (FastAPI Cloud)
`cd frontend; npm run build`, then start the backend (`fastapi run` or `uvicorn src:app`): it serves `frontend/dist` at `/`.
For FastAPI Cloud: run `npm --prefix frontend run build` first, set `GITHUB_TOKEN` as a secret, and run `fastapi deploy` from the repo root (`pyproject.toml` sets `entrypoint = "src:app"` and `.fastapicloudignore` includes `frontend/dist/`).

## Controls
| | Keyboard | PS controller | Mouse |
|---|---|---|---|
| Walk | WASD / arrows (Shift = run) | Left stick / D-pad (□ or R2 = run) | Click the ground |
| Enter building / select | Enter, Space, F | ✕ | Click a building / item |
| Back | Esc | ○ | Close button |
| Menu / fast travel | M, Tab | Options | ☰ Menu |
| Switch tabs | Q / E | L1 / R1 | Click a tab |

## Sound
Sound effects only (no music): footsteps that match the ground (grass, dirt road, plaza stone), doors, book pages and UI clicks from Kenney's CC0 packs
([RPG Audio](https://kenney.nl/assets/rpg-audio), [Interface Sounds](https://kenney.nl/assets/interface-sounds), [Impact Sounds](https://kenney.nl/assets/impact-sounds)),
in `frontend/public/sfx/`. Mute with the 🔊 button or "Sound" in the menu. See `docs/contracts/audio.md`.

## Editing content
Everything personal lives in `content/*.yaml` (profile, experience, projects, skills, site). Edit and refresh —
no restart. `content/_research.md` records where each fact came from.

## Structure
- `src/` — FastAPI app (`src/__init__.py`, `config.py`, `dependencies.py`, `schemas/`, and one folder per API feature: `experience/`, `github/`, `health/`, `profile/`, `projects/`, `skills/`)
- `tests/` — backend pytest suite
- `content/` — YAML portfolio content (`profile.yaml`, `experience.yaml`, `projects.yaml`, `skills.yaml`, `site.yaml`)
- `docs/` — spec and module contracts (the source of truth between modules)
- `frontend/src/input/` — one input layer for gamepad, keyboard, mouse
- `frontend/src/world/` — the procedurally drawn pixel town (`/world-demo.html` shows it alone)
- `frontend/src/ui/` — HUD, pause menu, panels, spatial focus navigation

## Windows .exe
`.venv\Scripts\python packaging\build.py` -> `dist/YoussefPortfolio.exe`, one file to send to anyone. See `packaging/README.md`.

## Tests
`.venv\Scripts\python -m pytest -q` · `cd frontend; npm test`
