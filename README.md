# micros

## Apps

### CICO stack (MatrixPortal S3 → FastAPI → Streamlit)

Physical clock-in/out from **MatrixPortal S3** UP/DOWN buttons over Wi-Fi, FastAPI backend, Streamlit visuals, Docker Compose for local testing.

```bash
cd cico-stack && docker compose up --build
# API  http://127.0.0.1:8000/docs
# UI   http://127.0.0.1:8501
```

Thonny / CircuitPython walkthrough: [cico-stack/README.md](cico-stack/README.md)

### Warehouse sim (software RFID + WMS task board)

```bash
cd warehouse-sim && npm install && npm start
# http://127.0.0.1:8787
```

## Docs

- Hardware sourcing: branch `cursor/uk-rfid-clock-in-sourcing-ce4a` → `docs/uk-rfid-clock-in-sourcing.md`
