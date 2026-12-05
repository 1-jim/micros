#!/usr/bin/env python3
"""
Host-side bridge: Pico USB serial JSON lines → FastAPI.

Run on the machine where Thonny/Pico is plugged in (not inside Docker unless
you pass through /dev/ttyACM0).

Example:
  pip install pyserial requests
  python tools/serial_bridge.py --port /dev/ttyACM0 --api http://127.0.0.1:8000

Windows: --port COM3
macOS:   --port /dev/cu.usbmodemXXXX
"""

from __future__ import annotations

import argparse
import json
import sys
import time

import requests

try:
    import serial
    from serial.tools import list_ports
except ImportError:
    print("Install pyserial: pip install pyserial", file=sys.stderr)
    raise


def list_serial_ports() -> None:
    ports = list(list_ports.comports())
    if not ports:
        print("No serial ports found.")
        return
    for p in ports:
        print(f"{p.device:20} {p.description}")


def forward_line(api: str, line: str) -> None:
    line = line.strip()
    if not line or not line.startswith("{"):
        return
    try:
        payload = json.loads(line)
    except json.JSONDecodeError:
        print("skip non-json:", line)
        return

    url = api.rstrip("/") + "/api/device/event"
    try:
        res = requests.post(url, json=payload, timeout=3)
        print(f"→ {payload.get('type')} {payload.get('direction', '')} [{res.status_code}] {res.text}")
    except requests.RequestException as exc:
        print("API error:", exc)


def main() -> int:
    parser = argparse.ArgumentParser(description="Pico serial → FastAPI CICO bridge")
    parser.add_argument("--port", help="Serial device, e.g. /dev/ttyACM0 or COM3")
    parser.add_argument("--baud", type=int, default=115200)
    parser.add_argument("--api", default="http://127.0.0.1:8000")
    parser.add_argument("--list", action="store_true", help="List serial ports and exit")
    args = parser.parse_args()

    if args.list:
        list_serial_ports()
        return 0

    if not args.port:
        print("Provide --port or use --list", file=sys.stderr)
        list_serial_ports()
        return 2

    print(f"Opening {args.port} @ {args.baud}, forwarding to {args.api}")
    while True:
        try:
            with serial.Serial(args.port, args.baud, timeout=1) as ser:
                print("Connected.")
                while True:
                    raw = ser.readline()
                    if not raw:
                        continue
                    try:
                        line = raw.decode("utf-8", errors="replace")
                    except Exception:
                        continue
                    print("←", line.strip())
                    forward_line(args.api, line)
        except serial.SerialException as exc:
            print(f"Serial disconnected ({exc}); retrying in 2s…")
            time.sleep(2)


if __name__ == "__main__":
    raise SystemExit(main())
