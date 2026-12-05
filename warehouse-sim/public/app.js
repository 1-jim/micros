const $ = (sel) => document.querySelector(sel);

const state = {
  overview: null,
  tasks: [],
  workers: [],
  terminals: [],
  customers: null,
  inventory: [],
  clockEvents: [],
  observability: null,
};

async function api(path, options) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { data });
  return data;
}

function fmtTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("en-GB", { hour12: false, timeZone: "Europe/London" }) + " LT";
}

function setMetrics(metrics) {
  const items = [
    ["Sim ticks", metrics.ticks],
    ["Workers in", metrics.workers_in],
    ["Open tasks", metrics.open_tasks],
    ["Done tasks", metrics.done_tasks],
    ["Clock events", metrics.clock_events],
    ["Rejected reads", metrics.rejected_reads],
    ["WMS actions", metrics.wms_actions],
  ];
  $("#metrics").innerHTML = items
    .map(
      ([label, value]) => `
      <div class="metric">
        <div class="label">${label}</div>
        <div class="value">${value ?? 0}</div>
      </div>`,
    )
    .join("");
}

function renderSites() {
  const sites = state.overview?.sites || [];
  $("#sites").innerHTML = sites
    .map(
      (s) => `
      <div class="site-row">
        <div>
          <strong>${s.id}</strong>
          <div class="pill ${s.country.toLowerCase()}">${s.country} · ${s.city}</div>
        </div>
        <div>
          <div>${s.name}</div>
          <div class="sub">${s.timezone}</div>
        </div>
        <div class="mono">
          in ${s.workers_in}<br />
          tasks ${s.open_tasks}<br />
          clocks ${s.clock_events}
        </div>
      </div>`,
    )
    .join("");
}

function renderPresence() {
  const presence = (state.overview?.presence || []).filter((p) => p.status === "in");
  if (!presence.length) {
    $("#presence").innerHTML = `<p class="sub">No workers clocked in — run a sim tick or inject an RFID signal.</p>`;
    return;
  }
  $("#presence").innerHTML = presence
    .map(
      (p) => `
      <div class="site-row">
        <div class="mono">${p.site_id}</div>
        <div>
          <strong>${p.display_name}</strong>
          <div class="sub">${p.role} · UID ${p.nfc_uid}</div>
        </div>
        <div class="mono">${fmtTime(p.since)}</div>
      </div>`,
    )
    .join("");
}

function renderChannelBreakdown() {
  const rows = state.overview?.channelBreakdown || [];
  if (!rows.length) {
    $("#channel-breakdown").innerHTML = `<p class="sub">No tasks yet — run a sim tick.</p>`;
    return;
  }
  $("#channel-breakdown").innerHTML = `
    <table class="table">
      <thead><tr><th>Channel</th><th>Status</th><th>Count</th></tr></thead>
      <tbody>
        ${rows
          .map(
            (r) =>
              `<tr><td><span class="ch ${r.channel}">${r.channel}</span></td><td>${r.status}</td><td class="mono">${r.count}</td></tr>`,
          )
          .join("")}
      </tbody>
    </table>`;
}

function renderBoard() {
  const columns = ["backlog", "assigned", "in_progress", "done"];
  const labels = {
    backlog: "Backlog",
    assigned: "Assigned",
    in_progress: "In progress",
    done: "Done",
  };
  $("#board").innerHTML = columns
    .map((status) => {
      const tasks = state.tasks.filter((t) => t.status === status);
      return `
        <div class="column">
          <h3>${labels[status]} (${tasks.length})</h3>
          ${tasks
            .map(
              (t) => `
              <div class="task">
                <div class="title">${t.title}</div>
                <div class="meta">
                  <span class="ch ${t.channel}">${t.channel}</span>
                  <span class="pill ${String(t.contract_country || "").toLowerCase()}">${t.site_id}</span>
                  <span>${t.customer_name || "—"}</span>
                  <span class="mono">${t.reference}</span>
                  ${t.worker_name ? `<span>${t.worker_name}</span>` : ""}
                  ${t.contract_country ? `<span>${t.contract_country}/${t.currency}</span>` : ""}
                </div>
              </div>`,
            )
            .join("") || `<p class="sub">Empty</p>`}
        </div>`;
    })
    .join("");
}

function renderContracts() {
  const acme = state.customers?.acmeUkPl || [];
  const all = state.customers?.contracts || [];
  $("#acme-contracts").innerHTML = acme
    .map(
      (c) => `
      <div class="contract-card highlight">
        <strong>${c.customer_name}</strong>
        <div class="pill ${c.country.toLowerCase()}" style="margin-top:6px">${c.country} contract</div>
        <div class="sub" style="margin-top:8px">
          ${c.id}<br />
          SLA: ${c.service_level}<br />
          Currency: ${c.currency}<br />
          Channels: ${c.channels}
        </div>
      </div>`,
    )
    .join("");

  $("#all-contracts").innerHTML = all
    .map(
      (c) => `
      <div class="contract-card">
        <strong>${c.customer_name}</strong> · ${c.country}
        <div class="sub" style="margin-top:6px">${c.service_level} · ${c.currency} · ${c.channels}</div>
      </div>`,
    )
    .join("");
}

function renderInventory() {
  const body = $("#inventory-table tbody");
  body.innerHTML = state.inventory
    .slice(0, 40)
    .map(
      (i) => `
      <tr>
        <td><span class="pill ${i.country.toLowerCase()}">${i.site_id}</span></td>
        <td class="mono">${i.sku}</td>
        <td>${i.sku_name}</td>
        <td class="mono">${i.on_hand}</td>
        <td class="mono">${i.reserved}</td>
      </tr>`,
    )
    .join("");
}

function renderRfidPanel() {
  const termSel = $("#sim-terminal");
  const uidSel = $("#sim-uid");
  termSel.innerHTML = state.terminals
    .map((t) => `<option value="${t.id}">${t.id} — ${t.label} (${t.site_id})</option>`)
    .join("");
  uidSel.innerHTML =
    state.workers
      .map(
        (w) =>
          `<option value="${w.nfc_uid}">${w.display_name} · ${w.nfc_uid} (${w.home_site_id})</option>`,
      )
      .join("") + `<option value="DEADBEEF000001">Unknown UID · DEADBEEF000001</option>`;

  $("#clock-events").innerHTML = state.clockEvents
    .slice(0, 30)
    .map(
      (e) => `
      <div class="log-item">
        <div class="when">${fmtTime(e.created_at)}</div>
        <div>
          <strong>${e.display_name || "Unknown"}</strong>
          ${e.direction} @ ${e.site_id} / ${e.terminal_id}
          ${e.accepted ? "" : `<span class="sev-warn"> rejected</span>`}
        </div>
        <div class="sub">${e.detail || ""} · ${e.source}</div>
      </div>`,
    )
    .join("");
}

function renderObs() {
  const events = state.observability?.events || [];
  $("#obs-log").innerHTML = events
    .map(
      (e) => `
      <div class="log-item">
        <div class="when">${fmtTime(e.created_at)} · ${e.category}${e.site_id ? " · " + e.site_id : ""}</div>
        <div class="${e.severity === "warn" ? "sev-warn" : e.severity === "error" ? "sev-error" : ""}">${e.message}</div>
      </div>`,
    )
    .join("");
}

function fillFilters() {
  const siteSel = $("#filter-site");
  const customerSel = $("#filter-customer");
  const siteVal = siteSel.value;
  const customerVal = customerSel.value;
  siteSel.innerHTML =
    `<option value="">All sites</option>` +
    (state.overview?.sites || []).map((s) => `<option value="${s.id}">${s.id}</option>`).join("");
  customerSel.innerHTML =
    `<option value="">All customers</option>` +
    (state.customers?.customers || [])
      .map((c) => `<option value="${c.id}">${c.name}</option>`)
      .join("");
  siteSel.value = siteVal;
  customerSel.value = customerVal;
}

async function loadTasks() {
  const q = new URLSearchParams();
  if ($("#filter-site").value) q.set("site", $("#filter-site").value);
  if ($("#filter-channel").value) q.set("channel", $("#filter-channel").value);
  if ($("#filter-customer").value) q.set("customer", $("#filter-customer").value);
  const data = await api(`/api/tasks?${q}`);
  state.tasks = data.tasks;
  renderBoard();
}

async function refresh() {
  const [overview, customers, inventory, workersData, clocks, observability] = await Promise.all([
    api("/api/overview"),
    api("/api/customers"),
    api("/api/inventory"),
    api("/api/workers"),
    api("/api/clock-events"),
    api("/api/observability"),
  ]);
  state.overview = overview;
  state.customers = customers;
  state.inventory = inventory.inventory;
  state.workers = workersData.workers;
  state.terminals = workersData.terminals;
  state.clockEvents = clocks.events;
  state.observability = observability;

  setMetrics(observability.metrics);
  fillFilters();
  renderSites();
  renderPresence();
  renderChannelBreakdown();
  renderContracts();
  renderInventory();
  renderRfidPanel();
  renderObs();
  await loadTasks();
}

function setupTabs() {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(`#panel-${btn.dataset.panel}`).classList.add("active");
    });
  });
}

function setupActions() {
  $("#btn-refresh").addEventListener("click", () => refresh().catch(console.error));
  $("#btn-tick").addEventListener("click", async () => {
    await api("/api/sim/tick", { method: "POST", body: JSON.stringify({ wmsCount: 3 }) });
    await refresh();
  });
  $("#btn-reset").addEventListener("click", async () => {
    if (!confirm("Reset database to seed and clear simulation history?")) return;
    await api("/api/sim/reset", { method: "POST", body: "{}" });
    await refresh();
  });
  $("#btn-inject").addEventListener("click", async () => {
    try {
      const result = await api("/api/sim/rfid", {
        method: "POST",
        body: JSON.stringify({
          terminal_id: $("#sim-terminal").value,
          nfc_uid: $("#sim-uid").value,
          source: "ui_manual",
        }),
      });
      $("#sim-result").textContent = JSON.stringify(result, null, 2);
    } catch (err) {
      $("#sim-result").textContent = JSON.stringify(err.data || { error: String(err) }, null, 2);
    }
    await refresh();
  });
  ["filter-site", "filter-channel", "filter-customer"].forEach((id) => {
    $(`#${id}`).addEventListener("change", () => loadTasks().catch(console.error));
  });
}

setupTabs();
setupActions();
refresh().catch(console.error);
