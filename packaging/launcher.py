"""Single-file Windows build entry point (see packaging/README.md).

Starts the FastAPI app (which also serves the built frontend) on a free local port and opens the
browser. Content and the built site are bundled inside the exe; close the window to stop.
"""

import os
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path


def bundle_dir() -> Path:
    # PyInstaller unpacks data files to sys._MEIPASS; in a plain run use the repo layout.
    return Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[1]))


def free_port(preferred: int = 8765) -> int:
    for port in (preferred, 0):
        with socket.socket() as s:
            try:
                s.bind(("127.0.0.1", port))
                return s.getsockname()[1]
            except OSError:
                continue
    raise RuntimeError("no free port")


def main() -> None:
    root = bundle_dir()
    data = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "YoussefPortfolio"
    data.mkdir(parents=True, exist_ok=True)
    os.environ.setdefault("CONTENT_DIR", str(root / "content"))
    os.environ.setdefault("FRONTEND_DIST", str(root / "frontend" / "dist"))
    os.environ.setdefault("DATA_DIR", str(data))

    import uvicorn

    from app.main import create_app

    port = free_port()
    url = f"http://127.0.0.1:{port}/"
    server = uvicorn.Server(uvicorn.Config(create_app(), host="127.0.0.1", port=port, log_level="warning"))

    def open_when_ready() -> None:
        while not server.started:
            time.sleep(0.05)
        webbrowser.open(url)

    print("Youssef Kenawy - portfolio town")
    print(f"Running at {url}  (it should open in your browser)")
    print("Close this window to stop.")
    if not os.environ.get("PORTFOLIO_NO_BROWSER"):  # set by smoke tests
        threading.Thread(target=open_when_ready, daemon=True).start()
    server.run()


if __name__ == "__main__":
    main()
