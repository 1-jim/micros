# micros

## Apps

### CICO stack (Pico buttons → FastAPI → Streamlit)

Physical clock-in/out from breadboard buttons, FastAPI backend, Streamlit visuals, Docker Compose for local testing.

```bash
cd cico-stack && docker compose up --build
# API  http://127.0.0.1:8000/docs
# UI   http://127.0.0.1:8501
```

Thonny deploy walkthrough: [cico-stack/README.md](cico-stack/README.md)

### Warehouse sim (software RFID + WMS task board)

```bash
cd warehouse-sim && npm install && npm start
# http://127.0.0.1:8787
```

## Docs

- Hardware sourcing: branch `cursor/uk-rfid-clock-in-sourcing-ce4a` → `docs/uk-rfid-clock-in-sourcing.md`
