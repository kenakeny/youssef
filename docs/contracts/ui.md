# UI contract (`frontend/src/ui/`)

React DOM on top of the world canvas. Pixel style to match the town: pixel font ("Press Start 2P" from
Google Fonts for headings, a readable mono/sans for body), chunky 2–4 px borders, parchment/wood panel
colours, no blur/glass. Must stay readable at phone width.

## App state (owned by `App.jsx`)
`openSection: SectionId | null`, `menuOpen: boolean`. World is paused whenever either is set.
- World `onEnter(id)` -> `openSection = id`.
- `back` with a panel open -> close it. `menu` toggles the pause menu.
- URL hash mirrors the open section (`#projects`) so sections are linkable; loading with a hash opens it.
  `#projects/<projectId>` deep-links straight to a project's detail view. Unknown ids are ignored.
- Closing a panel resumes the world one tick later (otherwise the same `confirm` press re-enters the building).

## Components
- `HUD` — always visible: owner name/title top-left; bottom-right control hints for the active device using
  `glyph()` (e.g. `✕ Interact  ○ Back  Options Menu` vs `Enter Interact  Esc Back  M Menu`); a small
  "controller connected" toast when a gamepad connects.
- `PauseMenu` — fast travel list of the 6 sections (selecting one closes the menu, calls
  `world.teleportTo(id)` and opens that panel), plus "Resume" and "Controls".
- `Panel` — shared modal frame: title, close button, optional tabs (`tabPrev`/`tabNext` switch), scrollable
  body (up/down scroll it when nothing focusable lies in that direction; mouse wheel / touch scroll natively.
  There is no right-stick scrolling: the input layer exposes no right-stick API).
- Section panels, one file each, each fetching its own data through `api/client.js`, with loading + error
  states:
  - `AboutPanel` — profile: name, title, tagline, about, links.
  - `ExperiencePanel` — tabs "Work" / "Education". Work: timeline of jobs (company, role, dates as
    "Jul 2026 – Aug 2026", single month shown once, highlights, stack chips); a job with `project_id` has a
    "View project" button that opens the Projects panel on that project. Education: degree, GPA, rank, coursework.
  - `ProjectsPanel` — grid of project cards (featured marked), confirm on a card opens detail view with
    description, stack chips, repo/demo buttons.
  - `SkillsPanel` — tabs "Stack" / "Learning".
  - `GithubPanel` — latest repos (name, description, language, stars, updated), confirm opens repo in new tab.
  - `ContactPanel` — a contact card, no form. Data from `getProfile()` (`email`, `links`). Styled as a pixel
    letter / postcard from the post office. Rows: Email (address shown, buttons "Copy" -> navigator.clipboard with a
    "Copied!" pixel toast and fallback to selecting the text, and "Send email" -> mailto:), GitHub (@username from the
    GitHub link, "Open profile"), LinkedIn ("Open profile"), plus any other link in `links` except mailto ones.
    Every button is `data-focusable` (controller/keyboard/mouse). External links open in a new tab.

## Focus navigation (`ui/focus.js`)
Spatial navigation for any open panel/menu:
- Focusable = elements with `data-focusable` inside the topmost open layer.
- `up/down/left/right` moves to the nearest focusable in that direction (by rect centre, direction cone);
  `confirm` = `element.click()` (or focus for inputs); visible focus ring in pixel style.
- Mouse hover moves focus to the hovered focusable; clicking works natively. The mouse and pad never fight:
  whichever was used last owns focus.
- Opening a layer focuses its first focusable (`[data-autofocus]` first, then the first one in
  `[data-panel-body]`); closing restores focus to where it was.
- Text fields are wrapped in `<label data-focusable data-field tabIndex={-1}>`: the pad/keys land on the
  wrapper, `confirm` focuses the inner input, `back` returns to the wrapper (only a second `back` closes).
- Every interactive element must carry `data-focusable`: the input layer swallows Tab/Enter/Space, so native
  browser focus and button activation by key do not work.

## API client (`api/client.js`)
`getProfile()`, `getExperience()`, `getProjects()`, `getProject(id)`, `getSkills()`, `getGithubRepos(limit)` — each returns parsed JSON or throws `ApiError {status, detail}`.

## Tests
Vitest + @testing-library/react: focus.js direction picking, Panel back/close, ContactPanel copy/mailto/links (mock fetch +
clipboard), HUD glyph switching, plus `client.test.js` and `format.test.js`.
