# MicroPython on ELEGOO ESP32 / MatrixPortal-class boards with Wi-Fi.
# Edit WIFI_* and API_BASE, then upload via Thonny as config.py + main.py.

WIFI_SSID = "YOUR_SSID"
WIFI_PASSWORD = "YOUR_PASSWORD"

# Host running docker compose (API published on 8000).
# Use your laptop's LAN IP, not localhost, from the ESP32's perspective.
API_BASE = "http://192.168.1.10:8000"

SITE_ID = "UK-LON"
TERMINAL_ID = "TERM-LON-ESP"
WORKER_ID = "W-100"
WORKER_NAME = "Aisha Khan"
NFC_UID = "04A1B2C3D4E5F6"

# Adjust to your button wiring (active low to GND).
PIN_BTN_IN = 14
PIN_BTN_OUT = 15
PIN_LED = 2

DEBOUNCE_MS = 250
