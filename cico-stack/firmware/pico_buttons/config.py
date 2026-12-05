# Copy or edit on-device after upload via Thonny.
# Pico H has no Wi-Fi — events go out as JSON lines over USB serial.
# A host-side bridge (tools/serial_bridge.py) POSTs them to FastAPI.

SITE_ID = "UK-LON"
TERMINAL_ID = "TERM-LON-PICO"
WORKER_ID = "W-100"
WORKER_NAME = "Aisha Khan"
NFC_UID = "04A1B2C3D4E5F6"  # simulated credential for this button desk

# Breadboard wiring from your Pico H prototype (change if your pins differ).
# Green = clock-in, red = clock-out. Buttons wire to GND (active low with pull-up).
PIN_BTN_IN = 14   # green
PIN_BTN_OUT = 15  # red
PIN_LED = 25      # onboard LED on many Pico boards (no-op if missing)

DEBOUNCE_MS = 250
HEARTBEAT_SEC = 30
