"""
Raspberry Pi Pico H — physical CICO buttons → USB serial JSON.

Deploy with Thonny:
  1. Install MicroPython UF2 on the Pico (Thonny → Interpreter → MicroPython Raspberry Pi Pico).
  2. Open this folder's config.py + main.py.
  3. Save both to the device (File → Save as → Raspberry Pi Pico), name them config.py and main.py.
  4. Run main.py once, or reboot — it auto-starts if saved as main.py.
  5. On the host: python tools/serial_bridge.py --port /dev/ttyACM0

Each button press emits one line of JSON to USB CDC serial for the host bridge.
"""

import sys
import time
import json

from machine import Pin

try:
    import config
except ImportError:
    # Fallback defaults if config.py missing on device
    class config:  # type: ignore
        SITE_ID = "UK-LON"
        TERMINAL_ID = "TERM-LON-PICO"
        WORKER_ID = "W-100"
        WORKER_NAME = "Demo Worker"
        NFC_UID = "04A1B2C3D4E5F6"
        PIN_BTN_IN = 14
        PIN_BTN_OUT = 15
        PIN_LED = 25
        DEBOUNCE_MS = 250
        HEARTBEAT_SEC = 30


def now_ms():
    return time.ticks_ms()


def emit(event_type, direction=None, detail=None):
    payload = {
        "type": event_type,
        "site_id": config.SITE_ID,
        "terminal_id": config.TERMINAL_ID,
        "worker_id": config.WORKER_ID,
        "worker_name": config.WORKER_NAME,
        "nfc_uid": config.NFC_UID,
        "source": "pico_buttons",
        "ts_ms": now_ms(),
    }
    if direction:
        payload["direction"] = direction
    if detail:
        payload["detail"] = detail
    line = json.dumps(payload)
    print(line)
    sys.stdout.flush()


def flash(led, times=1):
    if led is None:
        return
    for _ in range(times):
        led.on()
        time.sleep_ms(60)
        led.off()
        time.sleep_ms(60)


def main():
    btn_in = Pin(config.PIN_BTN_IN, Pin.IN, Pin.PULL_UP)
    btn_out = Pin(config.PIN_BTN_OUT, Pin.IN, Pin.PULL_UP)
    try:
        led = Pin(config.PIN_LED, Pin.OUT)
    except Exception:
        led = None

    last_in = 1
    last_out = 1
    last_fire_in = 0
    last_fire_out = 0
    last_hb = now_ms()

    emit("boot", detail="pico_buttons ready")
    flash(led, 2)

    while True:
        tin = btn_in.value()
        tout = btn_out.value()
        t = now_ms()

        # Active low: 1→0 edge = press
        if last_in == 1 and tin == 0 and time.ticks_diff(t, last_fire_in) > config.DEBOUNCE_MS:
            last_fire_in = t
            emit("cico", direction="in", detail="green button")
            flash(led, 1)

        if last_out == 1 and tout == 0 and time.ticks_diff(t, last_fire_out) > config.DEBOUNCE_MS:
            last_fire_out = t
            emit("cico", direction="out", detail="red button")
            flash(led, 2)

        if time.ticks_diff(t, last_hb) > config.HEARTBEAT_SEC * 1000:
            last_hb = t
            emit("heartbeat")

        last_in = tin
        last_out = tout
        time.sleep_ms(10)


if __name__ == "__main__":
    main()
