"""
Production WSGI Entrypoint for FractureAI Flask Backend.
Use with Gunicorn on Linux/Docker or Waitress on Windows:
    gunicorn --bind 0.0.0.0:7860 --workers 1 --threads 4 --timeout 180 wsgi:application
    python backend/wsgi.py
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app  # noqa: E402
from config import Config  # noqa: E402

application = app


if __name__ == "__main__":
    try:
        from waitress import serve

        print("=" * 65)
        print("FRACTUREAI PRODUCTION WSGI SERVER (WAITRESS)")
        print(f"* Listening on: http://{Config.HOST}:{Config.PORT}")
        print("=" * 65)
        serve(application, host=Config.HOST, port=Config.PORT, threads=4)
    except ImportError:
        application.run(host=Config.HOST, port=Config.PORT, debug=False)
