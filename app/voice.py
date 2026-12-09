"""Gemini Live voice tokens.

The browser must never see the raw GEMINI_API_KEY. This endpoint mints a
short-lived ephemeral token (Google's ``auth_tokens`` API) that the browser
uses to open a Live API session directly with Google. The token is
Live-API-only, v1beta-only, single-use and expires after 30 minutes.

Design note (v1): the token is minted WITHOUT liveConnectConstraints, so the
Nebras system instruction is sent by the browser in the Live connect config.
Locking the instruction server-side (``liveConnectConstraints`` /
``bidiGenerateContentSetup``) is a hardening step for later — it was left out
of v1 so a malformed constraints payload cannot break token minting entirely.
"""
import json
import logging
import urllib.request
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException

from app.config import get_settings

logger = logging.getLogger("nebras")

AUTH_TOKENS_URL = "https://generativelanguage.googleapis.com/v1beta/auth_tokens"


def mint_voice_token() -> dict:
    """Mint one ephemeral Live API token. Raises HTTPException on failure."""
    settings = get_settings()
    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=503,
            detail="Voice is not configured: GEMINI_API_KEY is missing on the server.",
        )
    now = datetime.now(timezone.utc)
    body = {
        "uses": 1,
        "expireTime": (now + timedelta(minutes=30)).isoformat().replace("+00:00", "Z"),
        "newSessionExpireTime": (now + timedelta(minutes=1)).isoformat().replace("+00:00", "Z"),
    }
    req = urllib.request.Request(
        AUTH_TOKENS_URL,
        data=json.dumps(body).encode(),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": settings.gemini_api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = json.loads(resp.read().decode())
    except Exception as exc:  # HTTPError, URLError, timeouts
        logger.warning("Gemini auth_tokens mint failed: %s", exc)
        raise HTTPException(status_code=502, detail="Could not start a voice session. Please try again.") from exc
    token_name = payload.get("name")
    if not token_name:
        logger.warning("Gemini auth_tokens response had no token name: %s", payload)
        raise HTTPException(status_code=502, detail="Could not start a voice session. Please try again.")
    return {"token": token_name, "expiresInSeconds": 1800}
