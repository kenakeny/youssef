# Youssef Kenawy — portfolio town

A personal portfolio you walk through: a top-down pixel-art town where every building is a section
(About, Experience, Projects, Skills, GitHub, Contact). Works with a PlayStation controller, keyboard, or mouse.

## Run (dev)
```powershell
# backend (FastAPI on :8000)
cd backend; .venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
# frontend (Vite on :5173, proxies /api to :8000)
cd frontend; npm run dev
```
Open http://localhost:5173. First-time setup: `py -3 -m venv backend\.venv`,
`backend\.venv\Scripts\python -m pip install -r backend\requirements.txt`, `cd frontend; npm install`.

## Run (single server)
`cd frontend; npm run build`, then start the backend: it serves `frontend/dist` at `/`.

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
- `docs/` — spec and module contracts (the source of truth between modules)
- `backend/app/modules/<name>/` — one folder per API feature; add a folder to add a feature
- `frontend/src/input/` — one input layer for gamepad, keyboard, mouse
- `frontend/src/world/` — the procedurally drawn pixel town (`/world-demo.html` shows it alone)
- `frontend/src/ui/` — HUD, pause menu, panels, spatial focus navigation

## Windows .exe
`backend\.venv\Scripts\python packaging\build.py` -> `dist/YoussefPortfolio.exe`, one file to send to anyone. See `packaging/README.md`.

## Tests
`cd backend; .venv\Scripts\python -m pytest -q` · `cd frontend; npm test`
