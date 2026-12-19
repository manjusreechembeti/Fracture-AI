"""
One-Click Local Launcher for FractureAI
Starts the Flask WSGI backend (Direct DenseNet-169 & YOLOv7 ONNX Inference)
and opens the web application in the default browser.
"""

import threading
import time
import webbrowser
from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR / "backend"))

from app import app  # noqa: E402
from config import Config  # noqa: E402


def main():
    host = "127.0.0.1" if Config.HOST == "0.0.0.0" else Config.HOST
    url = f"http://{host}:{Config.PORT}"

    print("=" * 65)
    print("LAUNCHING FRACTUREAI CLINICAL AI SERVER")
    print("=" * 65)
    print(f"* Target URL: {url}")
    print("=" * 65)

    def open_browser():
        time.sleep(1.5)
        print(f"\nOpening FractureAI in default browser: {url}")
        webbrowser.open(url)

    threading.Thread(target=open_browser, daemon=True).start()

    try:
        from waitress import serve

        serve(app, host=Config.HOST, port=Config.PORT, threads=4)
    except ImportError:
        app.run(host=Config.HOST, port=Config.PORT, debug=False)


if __name__ == "__main__":
    main()
