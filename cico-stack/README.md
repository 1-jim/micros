# CICO stack — MatrixPortal S3 → FastAPI → Streamlit

Physical **clock-in / clock-out** from the **Adafruit MatrixPortal S3** onboard buttons, into a **FastAPI** backend, with **Streamlit** visuals. **Docker Compose** runs API + dashboard for local testing.

```text
[MatrixPortal S3]
  BUTTON_UP   = clock-in
  BUTTON_DOWN = clock-out
        |  Wi-Fi HTTP POST /api/cico
        v
[FastAPI :8000]  <──  [Streamlit :8501]
```

Pico USB-serial and ESP32 samples remain under `firmware/` as alternates; **MatrixPortal S3 is the supported desk terminal**.

## 1. Start backend + Streamlit (Docker)

```bash
cd cico-stack
docker compose up --build
```

| Service | URL |
| --- | --- |
| FastAPI docs | http://127.0.0.1:8000/docs |
| Health | http://127.0.0.1:8000/health |
| Streamlit | http://127.0.0.1:8501 |

Smoke test without hardware:

```bash
curl -X POST http://127.0.0.1:8000/api/demo/seed
```

Without Docker:

```bash
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# other terminal
cd dashboard && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
API_BASE=http://127.0.0.1:8000 streamlit run app.py
```

## 2. Thonny walkthrough — MatrixPortal S3

### A. CircuitPython on the board (once)

1. Open **Thonny** → **Run → Select interpreter → CircuitPython**.
2. Double-tap **Reset** on the MatrixPortal S3 (or hold Boot + Reset per Adafruit docs) so it mounts as **CIRCUITPY**.
3. If needed, install/update CircuitPython UF2 for **Matrix Portal S3** from [circuitpython.org](https://circuitpython.org/board/adafruit_matrixportal_s3/).
4. Confirm the Thonny shell shows CircuitPython and the NeoPixel comes up.

### B. Libraries

1. Download the matching [CircuitPython library bundle](https://circuitpython.org/libraries).
2. Copy `adafruit_requests.mpy` into `CIRCUITPY/lib/` (see `firmware/matrixportal_s3/lib/README.md`).

### C. Configure Wi-Fi + API

1. Open `firmware/matrixportal_s3/settings.toml` in Thonny.
2. Set:
   - `CIRCUITPY_WIFI_SSID` / `CIRCUITPY_WIFI_PASSWORD`
   - `CICO_API_BASE` = your PC’s **LAN IP**, e.g. `http://192.168.1.23:8000`  
     (**not** `127.0.0.1` — that would mean the MatrixPortal itself)
3. **File → Save as… → CircuitPython device** → `settings.toml`.

Find your PC IP:

```bash
# Linux / macOS
ip route get 1.1.1.1 | awk '{print $7; exit}'   # or: hostname -I
# Windows
ipconfig
```

Ensure the PC firewall allows inbound TCP **8000** from the LAN.

### D. Deploy `code.py`

1. Open `firmware/matrixportal_s3/code.py`.
2. Save as `code.py` on the **CIRCUITPY** drive.
3. Soft-reboot (**Ctrl-D** in Thonny) or press **Reset**.
4. NeoPixel: red while connecting → green when Wi-Fi is up.
5. Press **UP** = clock-**in**, **DOWN** = clock-**out**.
6. Thonny shell should print `POST in 200 …` / `POST out 200 …`.
7. Refresh Streamlit — events and presence update (`source: matrixportal_s3`).

### E. Buttons

| MatrixPortal control | CICO role |
| --- | --- |
| **BUTTON_UP** (middle) | Clock **in** |
| **BUTTON_DOWN** (bottom) | Clock **out** |

To use external breadboard green/red instead, set in `settings.toml`:

```toml
CICO_BTN_IN = "D11"
CICO_BTN_OUT = "D12"
```

(wire buttons to GND; firmware enables internal pull-ups)

### F. Quick checks if POST fails

- Ping the PC from another LAN device; confirm `docker compose` published `0.0.0.0:8000`.
- From a laptop on the same Wi-Fi: `curl http://<pc-ip>:8000/health`
- NeoPixel stuck red → Wi-Fi SSID/password or `settings.toml` not on CIRCUITPY
- `ImportError: adafruit_requests` → library missing under `CIRCUITPY/lib/`

## 3. API cheat sheet

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/cico` | Record clock-in/out (MatrixPortal uses this) |
| POST | `/api/device/event` | Alternate serial-bridge envelope |
| GET | `/api/events` | Recent events |
| GET | `/api/presence` | Who is in/out |
| GET | `/api/stats` | Aggregates for Streamlit |
| POST | `/api/demo/seed` | Fake multi-site events |

## Layout

```text
cico-stack/
  docker-compose.yml
  backend/                         # FastAPI + SQLite
  dashboard/                       # Streamlit
  firmware/
    matrixportal_s3/               # PRIMARY — CircuitPython + Wi-Fi
      code.py
      settings.toml
      lib/README.md
    pico_buttons/                  # alternate USB-serial path
    esp32_wifi/                    # alternate generic ESP32 MicroPython
  tools/serial_bridge.py           # only needed for Pico USB path
```

## Alternates

- **Pico H** (no Wi-Fi): `firmware/pico_buttons/` + `tools/serial_bridge.py`
- **Generic ESP32 MicroPython**: `firmware/esp32_wifi/`

When M5Stack RFID2 is wired later, POST the same `/api/cico` body with a real `nfc_uid` — Streamlit stays unchanged.
