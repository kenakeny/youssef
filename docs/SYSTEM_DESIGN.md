# Portfolio Town — Complete System Design Document (HLD & LLD)

> **Editable Draw.io Diagrams (5 Pages):** [architecture.drawio](architecture.drawio) — open in [app.diagrams.net](https://app.diagrams.net/) or the VS Code Draw.io extension.
> - Page 1: HLD — System Overview
> - Page 2: LLD — Frontend & Game Loop
> - Page 3: LLD — Backend, Data & Packaging
> - Page 4: UML — Class Diagram (Backend Models & Frontend Subsystems)
> - Page 5: UML — Application State Machine & Request Flows

---

## 1. High-Level Design (HLD)

### 1.1 System Overview
**Portfolio Town** is an interactive, content-driven personal portfolio rendered as a top-down pixel-art town. Each building maps to a portfolio section (`about`, `experience`, `projects`, `skills`, `github`, `contact`) and is playable with a **PlayStation controller, keyboard, or mouse**.

```mermaid
flowchart LR
    U["User<br/>(PS Controller / Keyboard / Mouse)"] --> FE

    subgraph FE["Frontend SPA (React 18 + Vite + HTML5 Canvas)"]
        IN["Unified Input Layer<br/>(src/input/)"]
        W["Pixel Town Engine<br/>(src/world/)"]
        UI["RPG UI + Spatial Focus<br/>(src/ui/)"]
        AU["Web Audio SFX<br/>(src/audio/)"]
        API["API Client<br/>(src/api/client.js)"]
        IN --> W
        IN --> UI
        W --> AU
        UI --> API
    end

    subgraph BE["Backend Service (FastAPI + Uvicorn)"]
        APP["App Factory + Registry<br/>(app/main.py, core/registry.py)"]
        MODS["Auto-Discovered Modules<br/>health · profile · experience<br/>projects · skills · github"]
        YML["mtime-Cached YAML Loader<br/>(core/content.py)"]
        GHS["GitHub TTL Service<br/>(modules/github/service.py)"]
        APP --> MODS
        MODS --> YML
        MODS --> GHS
    end

    API -- "HTTP JSON (/api/*)" --> APP
    APP -. "Static SPA (/, /sfx/*)" .-> FE
    YML --> CMS[("Flat-File CMS<br/>content/*.yaml")]
    GHS -- "HTTPS GET" --> GH(("GitHub REST API"))
```

### 1.2 Runtime & Distribution Modes
| Mode | Entrypoint | Static Assets | API Routing |
|---|---|---|---|
| **Local Dev** | Vite `:5173` + Uvicorn `:8000` | Served by Vite (HMR) | Vite proxies `/api/*` → `:8000` |
| **Single Server** | `npm run build` + `uvicorn app.main:app` | FastAPI serves `frontend/dist` with SPA fallback | Same origin `/api/*` |
| **Portable Windows `.exe`** | `packaging/build.py` → `dist/YoussefPortfolio.exe` | Bundled in `sys._MEIPASS/frontend/dist` | `launcher.py` binds `127.0.0.1:8765` (or free port) and opens browser |

### 1.3 Key Non-Functional Requirements & Design Goals
- **Modularity:** Adding or removing a backend API feature requires only adding/removing a subpackage under `backend/app/modules/<name>/` (discovered via `pkgutil`; `main.py` never imports modules by name).
- **Zero-Ops Content Editing:** All personal data lives in `content/*.yaml` with `mtime`-based caching — edit and refresh without restarting the server.
- **Input Parity:** Controller, keyboard, and mouse are first-class citizens through one semantic action bus (`move`, `run`, `confirm`, `back`, `menu`, `tabPrev`, `tabNext`) and a spatial focus stack.
- **Fault Tolerance:** GitHub API failures degrade gracefully to stale in-memory cache; cold failures return `503` with UI retry buttons.
- **Security:** Path-traversal guard (`candidate.is_relative_to(root)`) on static file serving; optional contact form (in `backend/disabled/`) includes honeypot and per-IP rate limiting.

---

## 2. Low-Level Design (LLD)

### 2.1 Backend & Domain UML Class Diagram

```mermaid
classDiagram
    direction LR

    class Settings {
        +Path content_dir
        +Path data_dir
        +Path frontend_dist
        +str enabled_modules
        +str cors_origins
        +str|None github_token
        +int github_cache_seconds
        +int contact_rate_limit
        +enabled_module_list() list~str~|None
        +cors_origin_list() list~str~
    }

    class Module {
        +str name
        +APIRouter router
        +str prefix
        +Callable|None on_startup
    }

    class Registry {
        <<service>>
        +discover_modules(package: str) list~Module~
    }

    class ContentLoader {
        <<service>>
        -dict~Path, tuple~ _cache
        +load_yaml(content_dir: Path, name: str) Any
    }

    class GitHubService {
        <<service>>
        -dict~str, tuple~ _cache
        +github_fetcher(username: str, token: str|None) list~dict~
        +normalize(raw: list~dict~) list~Repo~
        +get_repos(username, token, ttl, fetcher) list~Repo~
        +reset_cache() None
    }

    class Profile {
        +str name
        +str title
        +str tagline
        +str about
        +str|None location
        +str|None email
        +list~Link~ links
    }

    class Link {
        +str label
        +str url
        +str icon
    }

    class Experience {
        +list~Job~ jobs
        +list~Education~ education
    }

    class Job {
        +str id
        +str company
        +str role
        +str|None location
        +YearMonth start
        +OptYearMonth end
        +list~str~ highlights
        +list~str~ stack
        +str|None project_id
    }

    class Education {
        +str school
        +str degree
        +str|None location
        +str|None gpa
        +str|None rank
        +YearMonth end
        +bool expected
        +list~str~ coursework
    }

    class Project {
        +str id
        +str title
        +str summary
        +str description
        +list~str~ stack
        +str|None repo_url
        +str|None demo_url
        +bool featured
        +str|None category
        +str|None highlight
    }

    class Skills {
        +list~StackGroup~ stack
        +list~LearningArea~ learning
    }

    class StackGroup {
        +str category
        +list~str~ items
    }

    class LearningArea {
        +str area
        +list~str~ topics
    }

    class Repo {
        +str name
        +str|None description
        +str url
        +str|None language
        +int stars
        +str pushed_at
        +list~str~ topics
    }

    Registry ..> Module : discovers
    Module ..> Settings : uses via DI
    Profile "1" *-- "0..*" Link : links
    Experience "1" *-- "0..*" Job : jobs
    Experience "1" *-- "0..*" Education : education
    Job "0..*" --> "0..1" Project : project_id
    Skills "1" *-- "0..*" StackGroup : stack
    Skills "1" *-- "0..*" LearningArea : learning
    GitHubService ..> Repo : normalizes
    ContentLoader ..> Profile : feeds YAML
    ContentLoader ..> Experience : feeds YAML
    ContentLoader ..> Project : feeds YAML
    ContentLoader ..> Skills : feeds YAML
```

---

### 2.2 Frontend Subsystems & UI Component Class Diagram

```mermaid
classDiagram
    direction TB

    class App {
        -SectionId|null openSection
        -object|null panelParams
        -bool menuOpen
        -WorldEngine worldRef
        -FocusStack stack
        +openPanel(id, params)
        +closePanel()
        +travel(id)
        +parseHash(hash)
        +toHash(section, params)
    }

    class InputManager {
        +string activeDevice
        +bool gamepadConnected
        +getMove() Vec2
        +isHeld(action) bool
        +on(action, cb) Unsubscribe
        +destroy() void
    }

    class WorldEngine {
        -Canvas backbuffer_320x180
        -PlayerState player
        -Camera cam
        -NavPath|null nav
        +pause() void
        +resume() void
        +teleportTo(sectionId) void
        +destroy() void
    }

    class FocusStack {
        -list~Layer~ layers
        +push(rootEl, handlers) LayerHandle
        +focusFirst(rootEl) void
        +move(direction) void
        +destroy() void
    }

    class AudioEngine {
        -bool muted
        +step(surface, pace) void
        +play(eventName) void
        +toggleMute() void
    }

    class ApiClient {
        <<service>>
        +getProfile() Promise~Profile~
        +getExperience() Promise~Experience~
        +getProjects() Promise~Project[]~
        +getProject(id) Promise~Project~
        +getSkills() Promise~Skills~
        +getGithubRepos(limit) Promise~Repo[]~
    }

    class ApiError {
        +int status
        +any detail
    }

    class Panel {
        +string id
        +string title
        +Tab[]|undefined tabs
        +string tab
        +onTab(id)
        +onClose()
        +onBack()
    }

    class ProjectsPanel {
        -string tab
        -string|null detailId
        -string|null lastId
        +filterProjects(projects, tab) Project[]
    }

    class ExperiencePanel {
        -string tab
        +onOpenSection(id, params)
    }

    class SkillsPanel {
        -string tab
    }

    class GithubPanel {
        +load() Promise
    }

    class AboutPanel
    class ContactPanel {
        -bool copied
        +copy() Promise
    }
    class PauseMenu {
        -string view
        +onResume()
        +onTravel(id)
    }
    class HUD {
        +string mode
        +bool hasTabs
    }

    App *-- WorldEngine : owns
    App *-- FocusStack : owns
    App --> InputManager : subscribes
    App --> AudioEngine : triggers SFX
    App *-- HUD : renders
    App *-- PauseMenu : toggles
    App *-- Panel : renders active section

    WorldEngine --> InputManager : reads move/run/confirm
    WorldEngine ..> AudioEngine : onStep callback
    FocusStack --> InputManager : reads dir/confirm/back/tabs

    Panel <|-- ProjectsPanel
    Panel <|-- ExperiencePanel
    Panel <|-- SkillsPanel
    Panel <|-- GithubPanel
    Panel <|-- AboutPanel
    Panel <|-- ContactPanel

    ProjectsPanel --> ApiClient : useApi()
    ExperiencePanel --> ApiClient : useApi()
    SkillsPanel --> ApiClient : useApi()
    GithubPanel --> ApiClient : useApi()
    AboutPanel --> ApiClient : useApi()
    ContactPanel --> ApiClient : useApi()
    ApiClient ..> ApiError : throws
```

---

### 2.3 Application & UI State Machine Diagram

```mermaid
stateDiagram-v2
    [*] --> WorldExploring : App Mount / Hash Empty

    state WorldExploring {
        [*] --> Idle
        Idle --> Walking : WASD / Stick / Click Ground
        Walking --> Idle : Stop / Arrive
        Walking --> NearDoor : Enter Door Trigger
        NearDoor --> Walking : Move Away
    }

    WorldExploring --> PanelOpen : Confirm at Door / Click Building / Hash Change
    WorldExploring --> PauseMenuOpen : Press M / Tab / Options / Menu Button

    state PanelOpen {
        [*] --> Loading : useApi() fetch
        Loading --> ErrorView : ApiError
        ErrorView --> Loading : Retry
        Loading --> ContentView : 200 OK

        state ContentView {
            [*] --> TabGrid : Projects (Featured/All/AI/Sys/Games) / Experience / Skills
            TabGrid --> TabGrid : Q/E or L1/R1 (Switch Tab)
            TabGrid --> DetailView : Select Project Card
            DetailView --> TabGrid : Back / < All projects
        }
    }

    state PauseMenuOpen {
        [*] --> MenuList
        MenuList --> ControlsView : Select "Controls"
        ControlsView --> MenuList : Back
    }

    PanelOpen --> DeferredResume : Esc / ○ / Close Button
    PauseMenuOpen --> DeferredResume : Resume / Esc / ○
    PauseMenuOpen --> PanelOpen : Fast Travel (teleportTo + openPanel)
    PanelOpen --> PanelOpen : Cross-Section Link (Experience → Projects Detail)

    DeferredResume --> WorldExploring : setTimeout(world.resume, 0)
```

> **Why `DeferredResume` exists:** Pressing `Enter`/`✕` on a panel's Close button fires synchronously. Resuming the world one tick later prevents the world's own `confirm` listener from catching the same press and immediately re-entering the building door underneath the player.

---

### 2.4 End-to-End Sequence Diagrams

#### Flow A: World Exploration → Projects Panel → Detail View
```mermaid
sequenceDiagram
    actor User
    participant In as InputManager
    participant W as WorldEngine
    participant App as App.jsx
    participant PP as ProjectsPanel
    participant API as FastAPI /api/projects
    participant YML as content/projects.yaml

    User->>In: Walk to Projects door + Press ✕ / Enter
    In->>W: action("confirm")
    W->>App: onEnter("projects")
    App->>W: pause()
    App->>App: history.replaceState("#projects")
    App->>PP: mount <ProjectsPanel />
    PP->>API: GET /api/projects
    API->>YML: load_yaml("projects") [mtime check]
    YML-->>API: YAML list
    API-->>PP: 200 JSON (featured-first Project[])
    PP-->>User: Render Featured tab (2-col showcase + highlight pills)
    User->>In: Press R1 / E (tabNext)
    In->>PP: cycle tab → "all" / "ai-ml" / "systems" / "games"
    User->>PP: Select project card ("bemo")
    PP-->>User: Hide tabs, show full description + stack + links
    User->>In: Press ○ / Esc twice
    PP->>App: onClose()
    App->>W: setTimeout(() => resume(), 0)
```

#### Flow B: Resilient GitHub Fetch (TTL Cache + Stale-on-Error Fallback)
```mermaid
sequenceDiagram
    participant UI as GithubPanel
    participant R as github/router.py
    participant S as github/service.py
    participant GH as api.github.com

    UI->>R: GET /api/github/repos?limit=12
    R->>S: get_repos(username, token, ttl=600, fetcher)
    alt Cache Hit (age < 600s)
        S-->>R: cached list[Repo]
        R-->>UI: 200 JSON (items[:12])
    else Cache Miss or Expired
        S->>GH: GET /users/{username}/repos?per_page=100
        alt GitHub 200 OK
            GH-->>S: raw JSON repos
            S->>S: normalize() [drop forks, sort pushed_at desc]
            S->>S: store (monotonic(), repos)
            S-->>R: fresh list[Repo]
            R-->>UI: 200 JSON (items[:12])
        else Timeout / 403 / 5xx
            alt Stale Cache Exists
                S-->>R: stale cached list[Repo]
                R-->>UI: 200 JSON (graceful degradation)
            else Cold Cache (no prior data)
                S-->>R: HTTPException(503)
                R-->>UI: 503 {"detail": "GitHub is unavailable right now"}
            end
        end
    end
```

---

### 2.5 API Contract & Data Schema Reference

| Endpoint | Method | Query / Path Params | Cache / Store | Response & Behavior |
|---|---|---|---|---|
| `/api/health` | `GET` | — | In-memory (`app.state`) | `200 { status: "ok", modules: string[] }` |
| `/api/profile` | `GET` | — | `profile.yaml` (`mtime`) | `200 Profile` |
| `/api/experience` | `GET` | — | `experience.yaml` (`mtime`) | `200 Experience` (`BeforeValidator` coerces YAML dates to `YYYY-MM`) |
| `/api/projects` | `GET` | — | `projects.yaml` (`mtime`) | `200 Project[]` (stable sort: `featured: true` first, then file order) |
| `/api/projects/{id}` | `GET` | `id: str` | `projects.yaml` (`mtime`) | `200 Project` or `404 { detail: "Project not found" }` |
| `/api/skills` | `GET` | — | `skills.yaml` (`mtime`) | `200 Skills` (`stack[]`, `learning[]`) |
| `/api/github/repos` | `GET` | `limit: int (1..50, default 12)` | 600s TTL + stale fallback | `200 Repo[]` (non-fork, `pushed_at` desc) or `503` |
| `/{full_path:path}` | `GET` | SPA route / asset | `frontend/dist` | Static asset if inside `root`, else `index.html`; `/api/*` returns `404` |

---

### 2.6 Packaging & Testing Architecture

#### Standalone Windows `.exe` Pipeline (`packaging/`)
1. `packaging/build.py` runs `npm run build`, stages only `content/*.yaml` (excluding `_research.md` and `_sources/`), enumerates all `backend/app/**/*.py` files into `--hidden-import` flags (so `pkgutil` works inside PyInstaller), and outputs `dist/YoussefPortfolio.exe`.
2. `packaging/launcher.py` resolves `sys._MEIPASS`, sets `CONTENT_DIR` and `FRONTEND_DIST`, binds `127.0.0.1:8765` (falling back to any OS-assigned free port), starts `uvicorn.Server`, and calls `webbrowser.open()` once `server.started` becomes `True`.

#### Automated Test Suite (168 Tests Total)
- **Backend (`pytest`, 23 tests):** `test_app.py` (module enable/disable, SPA fallback, traversal guard), `test_content_pages.py` (all content endpoints + 404), `test_experience.py` (YAML date coercion), `test_github.py` (TTL cache, stale fallback, 503 with fake fetcher), `test_real_content.py` (validates real `content/*.yaml` integrity, categories, highlights, and cross-references).
- **Frontend (`vitest` + Testing Library, 145 tests across 22 files):** Input normalization (`keyboard`, `gamepad`, `device`, `repeat`, `glyphs`, `textfield`), World engine (`physics`, `map`, `camera`, `loop`, `surface`, `font`, `index`), Audio (`audio/index`), API client (`client`), and UI (`focus`, `HUD`, `Panel`, `ProjectsPanel`, `ContactPanel`, `format`).
