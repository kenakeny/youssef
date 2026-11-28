# Windows .exe build

`dist/YoussefPortfolio.exe` is the whole site in one file (~18 MB): the FastAPI backend, the built
frontend, the content YAML and the sounds. No Python or Node needed to run it.

**Build** (from the repo root; needs npm and the backend venv):
```powershell
backend\.venv\Scripts\python -m pip install pyinstaller
backend\.venv\Scripts\python packaging\build.py
```
Rebuild after editing `content/*.yaml`: the YAML is baked into the exe.

**Run**: double-click. A console window opens, the site starts on http://127.0.0.1:8765 (or a free port)
and opens in the default browser. Close the window to stop. Windows SmartScreen will warn because the
exe isn't code-signed: "More info" -> "Run anyway". The GitHub section needs internet; everything else
works offline.

`launcher.py` points the backend at the bundled files through the same env vars the dev setup uses
(`CONTENT_DIR`, `FRONTEND_DIST`, `DATA_DIR` = `%LOCALAPPDATA%\YoussefPortfolio`). Set
`PORTFOLIO_NO_BROWSER=1` to start it without opening a browser.
