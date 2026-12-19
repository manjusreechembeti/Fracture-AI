"""
Retired Colab Client Placeholder.

Google Colab, ngrok, and Cloudflare tunnel inference dependencies have been removed.
FractureAI now performs direct server-side model inference through backend/inference.py.
This file is preserved only to avoid breaking legacy imports without deleting original files.
"""

from typing import Any, Dict, Tuple


class ColabClient:
    """Deprecated stub: remote Colab inference is no longer used."""

    @staticmethod
    def is_configured() -> bool:
        return False

    @staticmethod
    def check_health() -> Dict[str, Any]:
        return {
            "connected": False,
            "configured": False,
            "deprecated": True,
            "message": "Remote Colab inference has been retired. Direct server inference is active.",
        }

    @staticmethod
    def predict(*_args: Any, **_kwargs: Any) -> Tuple[bool, Dict[str, Any]]:
        return False, {
            "error": "Colab Inference Retired",
            "message": "Remote Colab inference has been removed. Use direct /api/analyze server inference.",
        }
