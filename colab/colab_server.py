"""
Retired Google Colab Inference Server Script.

Remote Google Colab, ngrok, and Cloudflare quick tunnel execution have been removed from FractureAI.
Production inference now runs directly on the Flask/WSGI backend via backend/inference.py
and backend/wsgi.py.

This placeholder preserves the original file path without keeping Colab runtime dependencies.
"""

if __name__ == "__main__":
    print(
        "colab/colab_server.py has been retired. "
        "Start direct server inference via backend/wsgi.py or backend/app.py instead."
    )
