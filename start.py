"""
One-Click Launcher for MURA X-Ray AI Diagnostics Project
Starts the Flask backend and automatically opens the dashboard in your default browser.
"""

import os
import sys
import time
import webbrowser
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
BACKEND_SCRIPT = BASE_DIR / "backend" / "app.py"

def main():
    print("=" * 65)
    print("🏥 LAUNCHING MURA X-RAY AI DIAGNOSTICS DASHBOARD")
    print("=" * 65)
    print("• Loading Environment...")
    print("• Target URL: http://127.0.0.1:5000")
    print("=" * 65)

    # Delay opening browser slightly until server binds to port
    def open_browser():
        time.sleep(1.5)
        print("\n🌐 Opening web dashboard in default browser...")
        webbrowser.open("http://127.0.0.1:5000")

    import threading
    t = threading.Thread(target=open_browser, daemon=True)
    t.start()

    # Run Flask app
    try:
        from backend.app import app, Config
        app.run(host=Config.HOST, port=Config.PORT, debug=False)
    except KeyboardInterrupt:
        print("\n👋 Server stopped.")
    except Exception as e:
        print(f"\n❌ Error starting server: {e}")
        input("Press Enter to exit...")

if __name__ == "__main__":
    main()
