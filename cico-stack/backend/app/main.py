from __future__ import annotations

import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DB_PATH = Path(__file__).resolve().parent.parent / "data" / "cico.db"
_lock = threading.Lock()


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def connect():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS cico_events (
              id TEXT PRIMARY KEY,
              site_id TEXT NOT NULL,
              terminal_id TEXT NOT NULL,
              worker_id TEXT,
              worker_name TEXT,
              nfc_uid TEXT,
              direction TEXT NOT NULL,
              source TEXT NOT NULL,
              detail TEXT,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS presence (
              worker_id TEXT PRIMARY KEY,
              worker_name TEXT,
              site_id TEXT NOT NULL,
              status TEXT NOT NULL,
              nfc_uid TEXT,
              since TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS device_heartbeats (
              terminal_id TEXT PRIMARY KEY,
              site_id TEXT,
              last_seen TEXT NOT NULL,
              payload TEXT
            );
            """
        )


class CicoIn(BaseModel):
    site_id: str = Field(examples=["UK-LON"])
    terminal_id: str = Field(examples=["TERM-LON-PICO"])
    direction: Literal["in", "out"]
    worker_id: str | None = "W-100"
    worker_name: str | None = "Demo Worker"
    nfc_uid: str | None = "04A1B2C3D4E5F6"
    source: str = "api"
    detail: str | None = None


class SerialEvent(BaseModel):
    """Envelope accepted from the USB serial bridge (boot/heartbeat/cico)."""

    type: Literal["cico", "boot", "heartbeat"]
    site_id: str | None = None
    terminal_id: str | None = None
    direction: Literal["in", "out"] | None = None
    worker_id: str | None = None
    worker_name: str | None = None
    nfc_uid: str | None = None
    source: str = "serial_bridge"
    detail: str | None = None
    ts_ms: int | None = None


app = FastAPI(title="CICO API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    init_db()


@app.get("/health")
def health() -> dict[str, Any]:
    with connect() as conn:
        events = conn.execute("SELECT COUNT(*) AS c FROM cico_events").fetchone()["c"]
        present = conn.execute(
            "SELECT COUNT(*) AS c FROM presence WHERE status = 'in'"
        ).fetchone()["c"]
    return {"ok": True, "events": events, "workers_in": present, "time": utcnow()}


def _record_cico(payload: CicoIn) -> dict[str, Any]:
    event_id = str(uuid4())
    ts = utcnow()
    with _lock, connect() as conn:
        conn.execute(
            """
            INSERT INTO cico_events
              (id, site_id, terminal_id, worker_id, worker_name, nfc_uid, direction, source, detail, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                event_id,
                payload.site_id,
                payload.terminal_id,
                payload.worker_id,
                payload.worker_name,
                payload.nfc_uid,
                payload.direction,
                payload.source,
                payload.detail,
                ts,
            ),
        )
        if payload.worker_id:
            conn.execute(
                """
                INSERT INTO presence (worker_id, worker_name, site_id, status, nfc_uid, since)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(worker_id) DO UPDATE SET
                  worker_name = excluded.worker_name,
                  site_id = excluded.site_id,
                  status = excluded.status,
                  nfc_uid = excluded.nfc_uid,
                  since = excluded.since
                """,
                (
                    payload.worker_id,
                    payload.worker_name,
                    payload.site_id,
                    payload.direction,
                    payload.nfc_uid,
                    ts,
                ),
            )
    return {
        "ok": True,
        "id": event_id,
        "created_at": ts,
        "direction": payload.direction,
        "site_id": payload.site_id,
        "worker_id": payload.worker_id,
    }


@app.post("/api/cico")
def create_cico(payload: CicoIn) -> dict[str, Any]:
    return _record_cico(payload)


@app.post("/api/device/event")
def device_event(event: SerialEvent) -> dict[str, Any]:
    """Ingest Pico serial-bridge messages (boot / heartbeat / cico)."""
    ts = utcnow()
    if event.type in {"boot", "heartbeat"}:
        if not event.terminal_id:
            raise HTTPException(400, "terminal_id required for heartbeat/boot")
        with connect() as conn:
            conn.execute(
                """
                INSERT INTO device_heartbeats (terminal_id, site_id, last_seen, payload)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(terminal_id) DO UPDATE SET
                  site_id = excluded.site_id,
                  last_seen = excluded.last_seen,
                  payload = excluded.payload
                """,
                (
                    event.terminal_id,
                    event.site_id,
                    ts,
                    event.model_dump_json(),
                ),
            )
        return {"ok": True, "type": event.type, "terminal_id": event.terminal_id}

    if event.type == "cico":
        if event.direction not in {"in", "out"}:
            raise HTTPException(400, "direction required for cico")
        return _record_cico(
            CicoIn(
                site_id=event.site_id or "UK-LON",
                terminal_id=event.terminal_id or "TERM-UNKNOWN",
                direction=event.direction,
                worker_id=event.worker_id,
                worker_name=event.worker_name,
                nfc_uid=event.nfc_uid,
                source=event.source or "serial_bridge",
                detail=event.detail,
            )
        )

    raise HTTPException(400, f"unsupported type {event.type}")


@app.get("/api/events")
def list_events(limit: int = Query(50, ge=1, le=500)) -> dict[str, Any]:
    with connect() as conn:
        rows = conn.execute(
            """
            SELECT * FROM cico_events
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return {"events": [dict(r) for r in rows]}


@app.get("/api/presence")
def list_presence() -> dict[str, Any]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT * FROM presence ORDER BY site_id, worker_name"
        ).fetchall()
    return {"presence": [dict(r) for r in rows]}


@app.get("/api/stats")
def stats() -> dict[str, Any]:
    with connect() as conn:
        by_dir = conn.execute(
            """
            SELECT direction, COUNT(*) AS count
            FROM cico_events
            GROUP BY direction
            """
        ).fetchall()
        by_site = conn.execute(
            """
            SELECT site_id, COUNT(*) AS count
            FROM cico_events
            GROUP BY site_id
            """
        ).fetchall()
        by_source = conn.execute(
            """
            SELECT source, COUNT(*) AS count
            FROM cico_events
            GROUP BY source
            """
        ).fetchall()
        recent = conn.execute(
            """
            SELECT * FROM cico_events
            ORDER BY created_at DESC
            LIMIT 12
            """
        ).fetchall()
        presence = conn.execute("SELECT * FROM presence").fetchall()
        devices = conn.execute("SELECT * FROM device_heartbeats").fetchall()
    return {
        "by_direction": [dict(r) for r in by_dir],
        "by_site": [dict(r) for r in by_site],
        "by_source": [dict(r) for r in by_source],
        "recent": [dict(r) for r in recent],
        "presence": [dict(r) for r in presence],
        "devices": [dict(r) for r in devices],
        "generated_at": utcnow(),
    }


@app.post("/api/demo/seed")
def demo_seed() -> dict[str, Any]:
    """Optional sample events for Streamlit without hardware."""
    samples = [
        CicoIn(site_id="UK-LON", terminal_id="TERM-LON-PICO", direction="in", worker_id="W-100", worker_name="Aisha Khan", source="demo"),
        CicoIn(site_id="UK-MAN", terminal_id="TERM-MAN-A", direction="in", worker_id="W-200", worker_name="Chloe Price", source="demo"),
        CicoIn(site_id="PL-WAW", terminal_id="TERM-WAW-A", direction="in", worker_id="W-300", worker_name="Ewa Nowak", source="demo"),
        CicoIn(site_id="UK-LON", terminal_id="TERM-LON-PICO", direction="out", worker_id="W-100", worker_name="Aisha Khan", source="demo"),
    ]
    results = [_record_cico(s) for s in samples]
    return {"ok": True, "seeded": len(results), "results": results}
