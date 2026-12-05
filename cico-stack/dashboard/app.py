from __future__ import annotations

import os
from datetime import datetime

import altair as alt
import pandas as pd
import requests
import streamlit as st

API_BASE = os.getenv("API_BASE", "http://127.0.0.1:8000").rstrip("/")

st.set_page_config(
    page_title="CICO visuals",
    layout="wide",
)

st.title("Clock-in / clock-out visuals")
st.caption(
    f"FastAPI backend: `{API_BASE}` · MatrixPortal S3 UP=in / DOWN=out · refresh for latest events"
)


def api_get(path: str):
    url = f"{API_BASE}{path}"
    res = requests.get(url, timeout=5)
    res.raise_for_status()
    return res.json()


def api_post(path: str, payload: dict | None = None):
    url = f"{API_BASE}{path}"
    res = requests.post(url, json=payload or {}, timeout=5)
    res.raise_for_status()
    return res.json()


cols = st.columns([1, 1, 1, 2])
with cols[0]:
    if st.button("Refresh", use_container_width=True):
        st.rerun()
with cols[1]:
    if st.button("Seed demo events", use_container_width=True):
        api_post("/api/demo/seed")
        st.rerun()
with cols[2]:
    auto = st.toggle("Auto-refresh 3s", value=False)

try:
    health = api_get("/health")
    stats = api_get("/api/stats")
except Exception as exc:
    st.error(f"Cannot reach FastAPI at {API_BASE}: {exc}")
    st.info("Start the stack with `docker compose up --build` from `cico-stack/`, or run uvicorn locally.")
    st.stop()

m1, m2, m3, m4 = st.columns(4)
m1.metric("API OK", "yes" if health.get("ok") else "no")
m2.metric("Total events", health.get("events", 0))
m3.metric("Workers in", health.get("workers_in", 0))
m4.metric("Server time (UTC)", health.get("time", "")[:19])

left, right = st.columns(2)

with left:
    st.subheader("Events by direction")
    df_dir = pd.DataFrame(stats.get("by_direction") or [])
    if df_dir.empty:
        st.write("No events yet — press Pico buttons or seed demo data.")
    else:
        chart = (
            alt.Chart(df_dir)
            .mark_bar()
            .encode(
                x=alt.X("direction:N", title="Direction"),
                y=alt.Y("count:Q", title="Count"),
                color=alt.Color("direction:N", legend=None),
            )
            .properties(height=260)
        )
        st.altair_chart(chart, use_container_width=True)

with right:
    st.subheader("Events by site")
    df_site = pd.DataFrame(stats.get("by_site") or [])
    if df_site.empty:
        st.write("No site breakdown yet.")
    else:
        chart = (
            alt.Chart(df_site)
            .mark_bar()
            .encode(
                x=alt.X("site_id:N", title="Site"),
                y=alt.Y("count:Q", title="Count"),
                color=alt.Color("site_id:N", legend=None),
            )
            .properties(height=260)
        )
        st.altair_chart(chart, use_container_width=True)

st.subheader("Live presence")
presence = pd.DataFrame(stats.get("presence") or [])
if presence.empty:
    st.write("Nobody clocked in.")
else:
    st.dataframe(presence, use_container_width=True, hide_index=True)

st.subheader("Recent CICO events")
recent = pd.DataFrame(stats.get("recent") or [])
if recent.empty:
    st.write("No events.")
else:
    st.dataframe(recent, use_container_width=True, hide_index=True)

st.subheader("Device heartbeats (Pico / ESP)")
devices = pd.DataFrame(stats.get("devices") or [])
if devices.empty:
    st.write("No device heartbeats yet (expected once serial bridge or ESP Wi-Fi client is running).")
else:
    st.dataframe(devices, use_container_width=True, hide_index=True)

st.divider()
st.markdown(
    f"""
**Manual API test**

```bash
curl -X POST {API_BASE}/api/cico \\
  -H 'content-type: application/json' \\
  -d '{{"site_id":"UK-LON","terminal_id":"TERM-LON-PICO","direction":"in","worker_id":"W-100","worker_name":"Aisha Khan","source":"curl"}}'
```
"""
)

if auto:
    import time

    time.sleep(3)
    st.rerun()
