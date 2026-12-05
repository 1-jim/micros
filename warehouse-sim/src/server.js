import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db.js";
import { seed } from "./seed.js";
import { createSimulator } from "./simulator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8787);

const db = openDb();
seed(db);
const sim = createSimulator(db);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

function rows(sql, params = []) {
  return db.prepare(sql).all(...params);
}

function row(sql, params = []) {
  return db.prepare(sql).get(...params);
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "warehouse-sim",
    ticks: Number(row("SELECT value FROM meta WHERE key = 'sim_ticks'")?.value || 0),
  });
});

app.get("/api/overview", (_req, res) => {
  const sites = rows(`
    SELECT s.*,
      (SELECT COUNT(*) FROM worker_presence wp WHERE wp.site_id = s.id AND wp.status = 'in') AS workers_in,
      (SELECT COUNT(*) FROM tasks t WHERE t.site_id = s.id AND t.status != 'done') AS open_tasks,
      (SELECT COUNT(*) FROM clock_events ce WHERE ce.site_id = s.id) AS clock_events
    FROM sites s
    ORDER BY s.id
  `);

  const channelBreakdown = rows(`
    SELECT channel, status, COUNT(*) AS count
    FROM tasks
    GROUP BY channel, status
  `);

  const contracts = rows(`
    SELECT c.*, cu.name AS customer_name
    FROM contracts c
    JOIN customers cu ON cu.id = c.customer_id
    ORDER BY cu.name, c.country
  `);

  const recentObs = rows(`
    SELECT * FROM observability_events
    ORDER BY created_at DESC
    LIMIT 40
  `);

  const presence = rows(`
    SELECT wp.*, w.display_name, w.nfc_uid, w.role
    FROM worker_presence wp
    JOIN workers w ON w.id = wp.worker_id
    ORDER BY wp.site_id, w.display_name
  `);

  res.json({ sites, channelBreakdown, contracts, recentObs, presence });
});

app.get("/api/tasks", (req, res) => {
  const { site, channel, customer } = req.query;
  let sql = `
    SELECT t.*,
           a.reference, a.qty, a.sku, a.priority, a.customer_id, a.contract_id,
           cu.name AS customer_name,
           c.country AS contract_country, c.currency, c.service_level,
           w.display_name AS worker_name
    FROM tasks t
    JOIN wms_actions a ON a.id = t.wms_action_id
    LEFT JOIN customers cu ON cu.id = a.customer_id
    LEFT JOIN contracts c ON c.id = a.contract_id
    LEFT JOIN workers w ON w.id = t.assigned_worker_id
    WHERE 1=1
  `;
  const params = [];
  if (site) {
    sql += " AND t.site_id = ?";
    params.push(site);
  }
  if (channel) {
    sql += " AND t.channel = ?";
    params.push(channel);
  }
  if (customer) {
    sql += " AND a.customer_id = ?";
    params.push(customer);
  }
  sql += " ORDER BY a.priority ASC, t.created_at DESC LIMIT 200";
  res.json({ tasks: rows(sql, params) });
});

app.get("/api/customers", (_req, res) => {
  const customers = rows("SELECT * FROM customers ORDER BY name");
  const contracts = rows(`
    SELECT c.*, cu.name AS customer_name
    FROM contracts c
    JOIN customers cu ON cu.id = c.customer_id
    ORDER BY cu.name, c.country
  `);
  const acmeDual = contracts.filter((c) => c.customer_id === "CUST-ACME");
  res.json({ customers, contracts, acmeUkPl: acmeDual });
});

app.get("/api/inventory", (req, res) => {
  const site = req.query.site;
  let sql = `
    SELECT i.*, s.name AS site_name, s.country, sl.name AS sku_name, sl.category
    FROM inventory i
    JOIN sites s ON s.id = i.site_id
    JOIN stock_lines sl ON sl.sku = i.sku
  `;
  const params = [];
  if (site) {
    sql += " WHERE i.site_id = ?";
    params.push(site);
  }
  sql += " ORDER BY i.site_id, i.sku";
  res.json({ inventory: rows(sql, params) });
});

app.get("/api/clock-events", (_req, res) => {
  res.json({
    events: rows(`
      SELECT ce.*, w.display_name, t.label AS terminal_label
      FROM clock_events ce
      LEFT JOIN workers w ON w.id = ce.worker_id
      JOIN terminals t ON t.id = ce.terminal_id
      ORDER BY ce.created_at DESC
      LIMIT 100
    `),
  });
});

app.get("/api/workers", (_req, res) => {
  res.json({
    workers: rows(`
      SELECT w.*, wp.status AS presence_status, wp.site_id AS presence_site, wp.since AS presence_since
      FROM workers w
      LEFT JOIN worker_presence wp ON wp.worker_id = w.id
      ORDER BY w.home_site_id, w.display_name
    `),
    terminals: rows("SELECT * FROM terminals ORDER BY site_id, id"),
  });
});

app.post("/api/sim/rfid", (req, res) => {
  const { terminal_id, nfc_uid, source } = req.body || {};
  if (!terminal_id || !nfc_uid) {
    return res.status(400).json({ ok: false, error: "terminal_id and nfc_uid required" });
  }
  const result = sim.injectRfidSignal({ terminal_id, nfc_uid, source: source || "manual_api" });
  res.status(result.ok ? 200 : 422).json(result);
});

app.post("/api/sim/tick", (req, res) => {
  const body = req.body || {};
  const result = sim.tick({
    wmsCount: Number(body.wmsCount ?? 2),
    progress: body.progress !== false,
    clocks: body.clocks !== false,
  });
  res.json({ ok: true, ...result });
});

app.post("/api/sim/reset", (_req, res) => {
  seed(db, { force: true });
  res.json({ ok: true, reset: true });
});

app.get("/api/observability", (_req, res) => {
  res.json({
    events: rows(`
      SELECT * FROM observability_events
      ORDER BY created_at DESC
      LIMIT 150
    `),
    metrics: {
      ticks: Number(row("SELECT value FROM meta WHERE key = 'sim_ticks'")?.value || 0),
      clock_events: row("SELECT COUNT(*) AS c FROM clock_events").c,
      rejected_reads: row("SELECT COUNT(*) AS c FROM clock_events WHERE accepted = 0").c,
      open_tasks: row("SELECT COUNT(*) AS c FROM tasks WHERE status != 'done'").c,
      done_tasks: row("SELECT COUNT(*) AS c FROM tasks WHERE status = 'done'").c,
      workers_in: row("SELECT COUNT(*) AS c FROM worker_presence WHERE status = 'in'").c,
      wms_actions: row("SELECT COUNT(*) AS c FROM wms_actions").c,
    },
  });
});

app.listen(port, () => {
  console.log(`warehouse-sim listening on http://127.0.0.1:${port}`);
});
