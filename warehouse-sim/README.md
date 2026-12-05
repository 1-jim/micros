# Warehouse sim — RFID + multi-site WMS demo

Software stand-in for the desk RFID kit: simulates NFC clock-in/out signals to site controllers, keeps a **central SQLite management database**, and synthesises a **task board** from a dummy WMS (inbound / e-commerce / wholesale) across UK and PL warehouses.

## What it demonstrates

- **Simulated controller signals** — inject an NFC UID at a terminal (`/api/sim/rfid`) or auto-tick
- **Multi-site observability** — UK-LON, UK-MAN, PL-WAW clock events + central log stream
- **Dummy WMS → task board** — backlog / assigned / in progress / done
- **Customer with UK + PL contracts** — Acme Retail Group (`CUST-ACME`) has `CTR-ACME-UK` (GBP) and `CTR-ACME-PL` (PLN); tasks route to matching country sites

## Quick start

```bash
cd warehouse-sim
npm install
npm start
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787).

```bash
npm test          # node:test suite
npm run seed -- --force   # reset DB (or use Reset in UI)
```

## API (selected)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/overview` | Sites, presence, channel breakdown |
| GET | `/api/tasks` | Task board (`?site=&channel=&customer=`) |
| GET | `/api/customers` | Customers + UK/PL contracts |
| GET | `/api/observability` | Metrics + event stream |
| POST | `/api/sim/rfid` | `{ terminal_id, nfc_uid }` → clock in/out |
| POST | `/api/sim/tick` | Generate WMS actions, clocks, progress tasks |
| POST | `/api/sim/reset` | Re-seed database |

## Data model (central DB)

`sites`, `terminals`, `workers` (NFC UIDs), `customers`, `contracts`, `stock_lines`, `inventory`, `wms_actions`, `tasks`, `clock_events`, `worker_presence`, `observability_events`.

Default DB path: `warehouse-sim/data/warehouse.db` (override with `WAREHOUSE_DB_PATH`).

## Relation to hardware

When the Grove2Dupont + RFID2 kit arrives, replace `source: "simulated"` injects with real UID reads from the ESP32/MatrixPortal posting to the same `/api/sim/rfid` (or a dedicated `/api/devices/clock`) endpoint — the central DB and task board stay unchanged.
