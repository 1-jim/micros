"""
Adafruit MatrixPortal S3 — CircuitPython CICO buttons → FastAPI

Uses onboard BUTTON_UP (clock-in) and BUTTON_DOWN (clock-out) by default,
posts JSON to POST {CICO_API_BASE}/api/cico over Wi-Fi.

Thonny deploy:
  1. Interpreter → CircuitPython (board mounts as CIRCUITPY)
  2. Save settings.toml + code.py onto CIRCUITPY
  3. Copy adafruit_requests into CIRCUITPY/lib/ (see lib/README.md)
  4. Soft reboot (Ctrl-D) or press Reset
"""

from __future__ import annotations

import json
import os
import time

import adafruit_requests
import board
import digitalio
import neopixel
import socketpool
import ssl
import wifi


def env(key: str, default: str = "") -> str:
    value = os.getenv(key)
    return default if value is None else value


def resolve_pin(name: str):
    """Map settings name to board pin (BUTTON_UP / BUTTON_DOWN / D11 / …)."""
    name = name.strip().upper()
    if hasattr(board, name):
        return getattr(board, name)
    raise ValueError(f"Unknown pin '{name}'. Use BUTTON_UP, BUTTON_DOWN, or a board.* pin.")


API_BASE = env("CICO_API_BASE", "http://192.168.1.10:8000").rstrip("/")
SITE_ID = env("CICO_SITE_ID", "UK-LON")
TERMINAL_ID = env("CICO_TERMINAL_ID", "TERM-LON-MPS3")
WORKER_ID = env("CICO_WORKER_ID", "W-100")
WORKER_NAME = env("CICO_WORKER_NAME", "Aisha Khan")
NFC_UID = env("CICO_NFC_UID", "04A1B2C3D4E5F6")
BTN_IN_NAME = env("CICO_BTN_IN", "BUTTON_UP")
BTN_OUT_NAME = env("CICO_BTN_OUT", "BUTTON_DOWN")
DEBOUNCE_S = 0.25

SSID = env("CIRCUITPY_WIFI_SSID")
PASSWORD = env("CIRCUITPY_WIFI_PASSWORD")

pixel = neopixel.NeoPixel(board.NEOPIXEL, 1, brightness=0.2, auto_write=True)
pixel[0] = (16, 0, 0)  # red until Wi-Fi up


def connect_wifi() -> None:
    if not SSID or SSID == "YOUR_SSID":
        raise RuntimeError("Set CIRCUITPY_WIFI_SSID / CIRCUITPY_WIFI_PASSWORD in settings.toml")
    print("Connecting Wi-Fi to", SSID)
    wifi.radio.connect(SSID, PASSWORD)
    print("IP", wifi.radio.ipv4_address)
    pixel[0] = (0, 16, 0)


def make_session():
    pool = socketpool.SocketPool(wifi.radio)
    return adafruit_requests.Session(pool, ssl.create_default_context())


def post_cico(session, direction: str, detail: str) -> bool:
    url = f"{API_BASE}/api/cico"
    body = {
        "site_id": SITE_ID,
        "terminal_id": TERMINAL_ID,
        "worker_id": WORKER_ID,
        "worker_name": WORKER_NAME,
        "nfc_uid": NFC_UID,
        "direction": direction,
        "source": "matrixportal_s3",
        "detail": detail,
    }
    try:
        response = session.post(
            url,
            data=json.dumps(body),
            headers={"Content-Type": "application/json"},
        )
        status = response.status_code
        text = response.text
        response.close()
        print("POST", direction, status, text)
        return 200 <= status < 300
    except Exception as exc:  # CircuitPython: network stack raises variously
        print("POST failed:", exc)
        return False


def make_button(pin) -> digitalio.DigitalInOut:
    btn = digitalio.DigitalInOut(pin)
    # Built-in UP/DOWN are active-low and need a pull-up.
    btn.switch_to_input(pull=digitalio.Pull.UP)
    return btn


def flash(color, times: int = 1) -> None:
    for _ in range(times):
        pixel[0] = color
        time.sleep(0.08)
        pixel[0] = (0, 16, 0)
        time.sleep(0.08)


def main() -> None:
    connect_wifi()
    session = make_session()

    btn_in = make_button(resolve_pin(BTN_IN_NAME))
    btn_out = make_button(resolve_pin(BTN_OUT_NAME))

    last_in_pressed = False
    last_out_pressed = False
    last_fire_in = 0.0
    last_fire_out = 0.0

    print("MatrixPortal S3 CICO ready →", API_BASE)
    print("IN =", BTN_IN_NAME, "OUT =", BTN_OUT_NAME)
    flash((0, 0, 32), 2)

    while True:
        now = time.monotonic()
        # Active low: False while pressed → invert
        pressed_in = not btn_in.value
        pressed_out = not btn_out.value

        if pressed_in and not last_in_pressed and (now - last_fire_in) > DEBOUNCE_S:
            last_fire_in = now
            ok = post_cico(session, "in", f"{BTN_IN_NAME} pressed")
            flash((0, 32, 16) if ok else (32, 0, 0), 1)

        if pressed_out and not last_out_pressed and (now - last_fire_out) > DEBOUNCE_S:
            last_fire_out = now
            ok = post_cico(session, "out", f"{BTN_OUT_NAME} pressed")
            flash((32, 16, 0) if ok else (32, 0, 0), 2)

        last_in_pressed = pressed_in
        last_out_pressed = pressed_out
        time.sleep(0.02)


try:
    main()
except Exception as exc:
    print("Fatal:", exc)
    pixel[0] = (32, 0, 0)
    raise
