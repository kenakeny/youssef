# youssef abdelazim — portfolio

My personal portfolio built with **Vite**, **React 18**, and **FastAPI**. Clean and scannable by default (with a playful spring-physics `KEN` hero), plus an optional playable pixel-art **Town Mode** because I have a habit of turning small side projects into unnecessarily large ones.

## 🛠 set-up

1. Create a Python virtual environment and install backend dependencies:
   ```powershell
   py -3 -m venv .venv
   .venv\Scripts\python -m pip install -e ".[dev]"
   ```
2. Install frontend dependencies:
   ```powershell
   cd frontend
   npm install
   ```
3. Run both servers in development (Vite proxies `/api` to FastAPI):
   ```powershell
   # terminal 1 — FastAPI on :8000
   .venv\Scripts\python -m uvicorn src:app --reload --port 8000

   # terminal 2 — Vite on :5173
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173`.

## 🚀 build & deploy

Build the frontend into `frontend/dist/` and serve everything from FastAPI on a single server:
```powershell
npm --prefix frontend run build
.venv\Scripts\python -m uvicorn src:app --port 8000
```

- **GitHub Pages (automatic):** push to `main` (and enable **Settings → Pages → Source: GitHub Actions**). `.github/workflows/deploy.yml` exports `content/*.yaml` + your GitHub repos into static JSON, builds `frontend/dist`, and deploys automatically on every push **and every Sunday** to keep repos fresh. Once you buy a custom domain, drop it into `frontend/public/CNAME`.
- **FastAPI Cloud:** run `npm --prefix frontend run build`, set `GITHUB_TOKEN` as a secret, and run `fastapi deploy` from the repo root.
- **Standalone Windows `.exe`:** run `.venv\Scripts\python packaging\build.py` to output `dist/YoussefPortfolio.exe` (see [packaging/README.md](packaging/README.md)).

## 🎮 town mode (`#town`)

Click **Town Mode** in the header (or visit `/#town`) to drop into a top-down pixel-art town where every building is a portfolio section — complete with duck dialogue, coffee collectibles, day/night lighting, and surface-matched sound effects from Kenney's CC0 packs (`frontend/public/sfx/`).

| Action | Keyboard | PlayStation Controller | Mouse |
|---|---|---|---|
| Walk / Run | `WASD` / Arrows (`Shift` to run) | Left stick / D-pad (`□` or `R2`) | Click ground |
| Enter / Select | `Enter`, `Space`, `F` | `✕` | Click building / item |
| Back / Close | `Esc` | `○` | Close button |
| Menu / Fast travel | `M`, `Tab` | `Options` | `☰ Menu` |
| Switch tabs | `Q` / `E` | `L1` / `R1` | Click a tab |
| Day / Night | `N` | — | `🌙` / `☀️` button |

## 📝 editing content

Everything personal lives in `content/*.yaml` (`profile.yaml`, `experience.yaml`, `projects.yaml`, `skills.yaml`, `site.yaml`). Edit and refresh — no restart needed.

- **GitHub repos:** pulled automatically from `/api/github/repos` and cached in memory for **1 week** (`604800s`, configurable via `GITHUB_CACHE_SECONDS`).

## 🎨 color codes

| Color | Hex |
|---|---|
| Dusk Indigo | `#22243D` |
| Slate Surface | `#30344E` |
| Warm Cream | `#F3E7D8` |
| Soft Slate | `#A7AEC6` |
| Peach | `#F1AF92` |
| Sage | `#9DBEAC` |
| Lavender | `#C2B3E5` |
| Soft Gold | `#D9C28C` |

## 🧪 tests

```powershell
# backend
.venv\Scripts\python -m pytest -q

# frontend
npm --prefix frontend test
```
