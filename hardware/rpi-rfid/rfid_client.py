#!/usr/bin/env python3
"""
AssetFlow Raspberry Pi 3 Model B+ (MFRC522) RFID Client

Reads RFID tag UIDs via SPI using mfrc522.SimpleMFRC522 and sends scan
events to the AssetFlow backend (`POST /api/rfid/scan`).

Security:
- Never hardcodes API keys or backend host IPs.
- Reads RFID_DEVICE_API_KEY and ASSETFLOW_API_URL from environment variables
  or a protected local `.env` file (`chmod 600`).
- Never logs or prints the API key.
"""

from __future__ import annotations

import osAC
import signal
import stat
import sys
import time
from pathlib import Path
from typing import Any, Dict, Optional

import requests


DEFAULT_CONFIG_PATHS = [
    Path.home() / ".config" / "assetflow" / "rfid.env",
    Path(__file__).resolve().parent / ".env",
]


def load_env_file(path: Path) -> None:
    """Load KEY=VALUE pairs from a local env file into os.environ (without overwriting)."""
    if not path.is_file():
        return

    # Warn if a POSIX config file is readable by group or others
    if os.name == "posix":
        mode = stat.S_IMODE(path.stat().st_mode)
        if mode & 0o077:
            print(
                f"[SECURITY WARNING] Config file '{path}' is readable by group/others "
                f"(mode {oct(mode)}). Run: chmod 600 {path}",
                file=sys.stderr,
            )

    with path.open("r", encoding="utf-8") as handle:
        for raw_line in handle:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip()
            if len(value) >= 2 and (
                (value.startswith('"') and value.endswith('"'))
                or (value.startswith("'") and value.endswith("'"))
            ):
                value = value[1:-1]
            if key:
                os.environ.setdefault(key, value)


def load_configuration() -> Dict[str, Any]:
    explicit_cfg = os.environ.get("RFID_CONFIG_FILE")
    if explicit_cfg:
        load_env_file(Path(explicit_cfg).expanduser())
    else:
        for candidate in DEFAULT_CONFIG_PATHS:
            if candidate.is_file():
                load_env_file(candidate)
                break

    api_url = os.environ.get("ASSETFLOW_API_URL", "").strip().rstrip("/")
    device_key = os.environ.get("RFID_DEVICE_API_KEY", "").strip()
    reader_id = os.environ.get("RFID_READER_ID", "rpi3b-mfrc522-01").strip()
    location = os.environ.get("RFID_LOCATION", "Engineering Lab").strip()
    poll_interval = float(os.environ.get("RFID_POLL_INTERVAL", "0.2"))
    removal_misses = int(os.environ.get("RFID_REMOVAL_MISSES", "4"))
    http_timeout = float(os.environ.get("RFID_HTTP_TIMEOUT", "5.0"))

    missing = []
    if not api_url:
        missing.append("ASSETFLOW_API_URL (e.g. http://<WINDOWS_LAPTOP_IP>:5000)")
    if not device_key:
        missing.append("RFID_DEVICE_API_KEY")

    if missing:
        print(
            "[CONFIG ERROR] Missing required configuration:\n  - "
            + "\n  - ".join(missing),
            file=sys.stderr,
        )
        sys.exit(1)

    if not (api_url.startswith("http://") or api_url.startswith("https://")):
        print(
            "[CONFIG ERROR] ASSETFLOW_API_URL must start with http:// or https://",
            file=sys.stderr,
        )
        sys.exit(1)

    if "localhost" in api_url or "127.0.0.1" in api_url:
        print(
            "[NETWORK WARNING] ASSETFLOW_API_URL points to localhost/127.0.0.1. "
            "On a Raspberry Pi, use your Windows laptop's LAN IP address instead.",
            file=sys.stderr,
        )

    return {
        "api_url": api_url,
        "device_key": device_key,
        "reader_id": reader_id or "rpi3b-mfrc522-01",
        "location": location or None,
        "poll_interval": max(0.05, poll_interval),
        "removal_misses": max(1, removal_misses),
        "http_timeout": max(1.0, http_timeout),
    }


def check_backend_health(session: requests.Session, api_url: str, timeout: float) -> None:
    health_url = f"{api_url}/api/health"
    try:
        resp = session.get(health_url, timeout=timeout)
        if resp.ok:
            print(f"[OK] Connected to AssetFlow backend at {api_url}")
        else:
            print(f"[WARN] Backend health check returned HTTP {resp.status_code} ({health_url})")
    except requests.RequestException as exc:
        print(
            f"[WARN] Backend not reachable at {health_url} yet ({exc}). "
            "Reader will keep running and retry on card scan."
        )


def post_scan(
    session: requests.Session,
    config: Dict[str, Any],
    rfid_uid: str,
) -> None:
    scan_url = f"{config['api_url']}/api/rfid/scan"
    payload: Dict[str, Any] = {
        "rfidUid": rfid_uid,
        "readerId": config["reader_id"],
    }
    if config["location"]:
        payload["location"] = config["location"]

    headers = {
        "Content-Type": "application/json",
        "x-device-key": config["device_key"],
    }

    try:
        resp = session.post(
            scan_url,
            json=payload,
            headers=headers,
            timeout=config["http_timeout"],
        )
    except requests.Timeout:
        print(f"[ERROR] Scan POST timed out after {config['http_timeout']}s for UID {rfid_uid}")
        return
    except requests.ConnectionError:
        print(
            f"[ERROR] Cannot reach AssetFlow backend at {config['api_url']} "
            f"(UID {rfid_uid} not recorded)."
        )
        return
    except requests.RequestException as exc:
        print(f"[ERROR] Network error sending scan for UID {rfid_uid}: {exc}")
        return

    try:
        body = resp.json()
    except ValueError:
        body = {}

    if not resp.ok:
        err_msg = body.get("message") or resp.reason or "Unknown server error"
        if resp.status_code == 401:
            print("[AUTH FAILED] HTTP 401 — verify RFID_DEVICE_API_KEY matches the backend .env")
        elif resp.status_code == 503:
            print("[SERVER UNAVAILABLE] HTTP 503 — RFID_DEVICE_API_KEY is not configured on backend")
        else:
            print(f"[FAILED] HTTP {resp.status_code} for UID {rfid_uid}: {err_msg}")
        return

    data = body.get("data") or {}
    duplicate_ignored = bool(data.get("duplicateIgnored"))
    matched = bool(data.get("matched"))
    asset = data.get("asset")

    if duplicate_ignored:
        cooldown = data.get("cooldownSeconds", 5)
        if matched and asset:
            print(
                f"[DUPLICATE IGNORED] UID {rfid_uid} -> {asset.get('name')} "
                f"({asset.get('assetTag')}) within {cooldown}s backend cooldown"
            )
        else:
            print(
                f"[DUPLICATE IGNORED] Unregistered UID {rfid_uid} within {cooldown}s backend cooldown"
            )
        return

    if matched and asset:
        print(
            f"[MATCHED] UID {rfid_uid} -> {asset.get('name')} ({asset.get('assetTag')}) "
            f"| Status: {asset.get('status')} | Location: {asset.get('location') or 'N/A'}"
        )
    else:
        print(
            f"[UNREGISTERED] UID {rfid_uid} recorded in scan history. "
            "Assign this UID to an asset in AssetFlow UI."
        )


def main() -> int:
    config = load_configuration()

    try:
        import RPi.GPIO as GPIO
        from mfrc522 import SimpleMFRC522
    except ImportError as exc:
        print(
            f"[HARDWARE ERROR] Failed to import Raspberry Pi RFID libraries ({exc}).\n"
            "Ensure you activated ~/rfid-env (`source ~/rfid-env/bin/activate`) on the Raspberry Pi.",
            file=sys.stderr,
        )
        return 1

    running = True

    def handle_sigterm(_signum: int, _frame: Any) -> None:
        nonlocal running
        running = False

    signal.signal(signal.SIGTERM, handle_sigterm)

    reader = SimpleMFRC522()
    session = requests.Session()

    print("====================================================")
    print("AssetFlow Raspberry Pi MFRC522 RFID Client")
    print(f"Backend URL : {config['api_url']}")
    print(f"Reader ID   : {config['reader_id']}")
    print(f"Location    : {config['location'] or 'N/A'}")
    print("Device Auth : x-device-key configured (redacted)")
    print("====================================================")

    check_backend_health(session, config["api_url"], config["http_timeout"])
    print("Ready. Present an RFID card/tag to scan (Ctrl+C to exit)...")

    active_uid: Optional[str] = None
    miss_count = 0

    try:
        while running:
            try:
                raw_id = reader.read_id_no_block()
            except Exception as exc:
                print(f"[READER WARN] Transient MFRC522 read error: {exc}")
                time.sleep(config["poll_interval"])
                continue

            if raw_id is not None:
                uid_str = str(raw_id).strip()
                miss_count = 0

                # Suppress repeated POSTs while the same card remains on the reader
                if uid_str != active_uid:
                    active_uid = uid_str
                    print(f"\n[TAG DETECTED] UID: {uid_str}")
                    post_scan(session, config, uid_str)
            else:
                if active_uid is not None:
                    miss_count += 1
                    if miss_count >= config["removal_misses"]:
                        print(f"[TAG REMOVED] UID {active_uid} cleared; ready for next scan.")
                        active_uid = None
                        miss_count = 0

            time.sleep(config["poll_interval"])

    except KeyboardInterrupt:
        print("\n[EXIT] Stopping RFID client (Ctrl+C)...")
    finally:
        session.close()
        try:
            GPIO.cleanup()
            print("[CLEANUP] GPIO resources released cleanly.")
        except Exception as cleanup_exc:
            print(f"[CLEANUP WARN] GPIO cleanup notice: {cleanup_exc}", file=sys.stderr)

    return 0


if __name__ == "__main__":
    sys.exit(main())
