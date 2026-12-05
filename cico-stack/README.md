# CICO stack — Pico buttons → FastAPI → Streamlit

Physical **clock-in / clock-out** from the breadboard buttons, into a **FastAPI** backend, with **Streamlit** visuals. **Docker Compose** runs API + dashboard for local testing.

```text
[Pico H buttons] --USB serial JSON--> [serial_bridge.py on host] --HTTP--> [FastAPI :8000]
                                                                           |
                                                                     [Streamlit :8501]

Optional: [ESP32 Wi-Fi MicroPython] --HTTP POST /api/cico--------------> [FastAPI]
```

Your **Pico H** has no Wi-Fi, so the default path is USB serial + host bridge. Use the ESP32 firmware if you prefer direct Wi-Fi.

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

Without Docker:

```bash
# terminal A
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# terminal B
cd dashboard && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
API_BASE=http://127.0.0.1:8000 streamlit run app.py
```

Smoke test without hardware:

```bash
curl -X POST http://127.0.0.1:8000/api/demo/seed
# or click "Seed demo events" in Streamlit
```

## 2. Thonny walkthrough — Pico H buttons

### A. Flash MicroPython (once)

1. Open **Thonny**.
2. **Run → Select interpreter → MicroPython (Raspberry Pi Pico)**.
3. Hold the Pico’s **BOOTSEL** button, plug USB, release — it mounts as a drive.
4. In Thonny, install firmware if prompted (or drag the official Pico `.uf2`).
5. Confirm the shell shows `MicroPython` and a `>>>` prompt.

### B. Match button pins

Default firmware expects:

| Button | Role | GPIO | Wiring |
| --- | --- | --- | --- |
| Green | Clock **in** | GP14 | To GND (internal pull-up) |
| Red | Clock **out** | GP15 | To GND (internal pull-up) |

If your breadboard uses other pins, edit `firmware/pico_buttons/config.py` before upload.

### C. Deploy code from Thonny

1. Open `firmware/pico_buttons/config.py` in Thonny.
2. **File → Save as… → Raspberry Pi Pico** → save as `config.py`.
3. Open `firmware/pico_buttons/main.py`.
4. **Save as… → Raspberry Pi Pico** → save as `main.py` (auto-runs on boot).
5. Click **Run** (or unplug/replug USB).
6. Shell should print a JSON `boot` line, then JSON on each button press.

Example line:

```json
{"type":"cico","site_id":"UK-LON","terminal_id":"TERM-LON-PICO","direction":"in","source":"pico_buttons",...}
```

Stop Thonny’s plotter/exclusive lock if the serial bridge cannot open the port.

### D. Host serial bridge → FastAPI

On the **same PC** that has the Pico (with Docker API on port 8000):

```bash
cd cico-stack
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r tools/requirements.txt

# discover port
python tools/serial_bridge.py --list

# Linux example
python tools/serial_bridge.py --port /dev/ttyACM0 --api http://127.0.0.1:8000

# Windows example
python tools/serial_bridge.py --port COM3 --api http://127.0.0.1:8000
```

Press **green** → Streamlit should show a clock-**in**; **red** → clock-**out**.

## 3. Optional — ESP32 Wi-Fi (no serial bridge)

1. Thonny interpreter: **MicroPython (ESP32)**.
2. Edit `firmware/esp32_wifi/config.py`: `WIFI_SSID`, `WIFI_PASSWORD`, `API_BASE` = your PC’s LAN IP (`http://192.168.x.x:8000`).
3. Upload `config.py` + `main.py` to the board.
4. Buttons POST directly to `/api/cico`.

## 4. API cheat sheet

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/cico` | Record clock-in/out |
| POST | `/api/device/event` | Pico serial envelope (`boot` / `heartbeat` / `cico`) |
| GET | `/api/events` | Recent events |
| GET | `/api/presence` | Who is in/out |
| GET | `/api/stats` | Aggregates for Streamlit |
| POST | `/api/demo/seed` | Fake multi-site events |

## Layout

```text
cico-stack/
  docker-compose.yml
  backend/          # FastAPI + SQLite
  dashboard/        # Streamlit
  firmware/
    pico_buttons/   # Pico H MicroPython (USB serial)
    esp32_wifi/     # Optional ESP32 Wi-Fi client
  tools/
    serial_bridge.py
```

## Notes

- Keep Thonny **disconnected** from the serial port while `serial_bridge.py` is running (only one process can own the CDC port).
- From Docker containers, `localhost` is the container itself; the bridge on the host should use `http://127.0.0.1:8000` (published port).
- When you add the M5Stack RFID2 later, POST the same `/api/cico` shape with real `nfc_uid` values — Streamlit needs no change.
