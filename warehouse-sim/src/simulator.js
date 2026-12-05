import { randomUUID } from "node:crypto";

const CHANNELS = ["inbound", "ecommerce", "wholesale"];

function nowIso() {
  return new Date().toISOString();
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function channelTitle(channel, sku, qty, customerName) {
  switch (channel) {
    case "inbound":
      return `Receive ${qty}× ${sku}`;
    case "ecommerce":
      return `Pick e-com ${qty}× ${sku} for ${customerName}`;
    case "wholesale":
      return `Stage wholesale ${qty}× ${sku} for ${customerName}`;
    default:
      return `${channel} ${sku}`;
  }
}

export function createSimulator(db) {
  const stmts = {
    sites: db.prepare("SELECT * FROM sites"),
    workers: db.prepare("SELECT * FROM workers"),
    terminalsBySite: db.prepare("SELECT * FROM terminals WHERE site_id = ?"),
    workerByUid: db.prepare("SELECT * FROM workers WHERE nfc_uid = ?"),
    presence: db.prepare("SELECT * FROM worker_presence WHERE worker_id = ?"),
    upsertPresence: db.prepare(`
      INSERT INTO worker_presence (worker_id, site_id, status, since)
      VALUES (@worker_id, @site_id, @status, @since)
      ON CONFLICT(worker_id) DO UPDATE SET
        site_id = excluded.site_id,
        status = excluded.status,
        since = excluded.since
    `),
    insertClock: db.prepare(`
      INSERT INTO clock_events
        (id, terminal_id, site_id, worker_id, nfc_uid, direction, source, accepted, detail, created_at)
      VALUES
        (@id, @terminal_id, @site_id, @worker_id, @nfc_uid, @direction, @source, @accepted, @detail, @created_at)
    `),
    obs: db.prepare(`
      INSERT INTO observability_events
        (id, category, site_id, severity, message, payload, created_at)
      VALUES
        (@id, @category, @site_id, @severity, @message, @payload, @created_at)
    `),
    contracts: db.prepare(`
      SELECT c.*, cu.name AS customer_name
      FROM contracts c
      JOIN customers cu ON cu.id = c.customer_id
      WHERE c.active = 1
    `),
    stock: db.prepare("SELECT sku, name FROM stock_lines"),
    insertAction: db.prepare(`
      INSERT INTO wms_actions
        (id, channel, site_id, customer_id, contract_id, sku, qty, priority, reference, created_at)
      VALUES
        (@id, @channel, @site_id, @customer_id, @contract_id, @sku, @qty, @priority, @reference, @created_at)
    `),
    insertTask: db.prepare(`
      INSERT INTO tasks
        (id, wms_action_id, site_id, channel, title, status, assigned_worker_id, created_at, updated_at)
      VALUES
        (@id, @wms_action_id, @site_id, @channel, @title, @status, @assigned_worker_id, @created_at, @updated_at)
    `),
    openTasks: db.prepare(`
      SELECT * FROM tasks WHERE status IN ('backlog', 'assigned', 'in_progress') ORDER BY created_at
    `),
    updateTask: db.prepare(`
      UPDATE tasks SET status = @status, assigned_worker_id = @assigned_worker_id, updated_at = @updated_at
      WHERE id = @id
    `),
    clockedInAtSite: db.prepare(`
      SELECT wp.worker_id, w.display_name, w.role
      FROM worker_presence wp
      JOIN workers w ON w.id = wp.worker_id
      WHERE wp.site_id = ? AND wp.status = 'in'
    `),
    adjustInv: db.prepare(`
      UPDATE inventory SET on_hand = MAX(0, on_hand + @delta), reserved = MAX(0, reserved + @reserved_delta)
      WHERE site_id = @site_id AND sku = @sku
    `),
    getMeta: db.prepare("SELECT value FROM meta WHERE key = ?"),
    setMeta: db.prepare(`
      INSERT INTO meta (key, value) VALUES (@key, @value)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `),
  };

  function logObs({ category, site_id = null, severity = "info", message, payload = null }) {
    stmts.obs.run({
      id: randomUUID(),
      category,
      site_id,
      severity,
      message,
      payload: payload ? JSON.stringify(payload) : null,
      created_at: nowIso(),
    });
  }

  /** Simulate an NFC/RFID presentation at a terminal (software stand-in for the hardware kit). */
  function injectRfidSignal({ terminal_id, nfc_uid, source = "simulated" }) {
    const terminal = db.prepare("SELECT * FROM terminals WHERE id = ?").get(terminal_id);
    if (!terminal) {
      return { ok: false, error: "unknown_terminal" };
    }

    const worker = stmts.workerByUid.get(nfc_uid);
    const ts = nowIso();

    if (!worker) {
      stmts.insertClock.run({
        id: randomUUID(),
        terminal_id,
        site_id: terminal.site_id,
        worker_id: null,
        nfc_uid,
        direction: "rejected",
        source,
        accepted: 0,
        detail: "Unknown UID — not enrolled",
        created_at: ts,
      });
      logObs({
        category: "rfid",
        site_id: terminal.site_id,
        severity: "warn",
        message: `Rejected unknown NFC UID ${nfc_uid} at ${terminal_id}`,
        payload: { terminal_id, nfc_uid },
      });
      return { ok: false, error: "unknown_uid", terminal };
    }

    const presence = stmts.presence.get(worker.id);
    const direction = !presence || presence.status === "out" ? "in" : "out";

    stmts.insertClock.run({
      id: randomUUID(),
      terminal_id,
      site_id: terminal.site_id,
      worker_id: worker.id,
      nfc_uid,
      direction,
      source,
      accepted: 1,
      detail: `${worker.display_name} clocked ${direction}`,
      created_at: ts,
    });

    stmts.upsertPresence.run({
      worker_id: worker.id,
      site_id: terminal.site_id,
      status: direction,
      since: ts,
    });

    logObs({
      category: "rfid",
      site_id: terminal.site_id,
      severity: "info",
      message: `${worker.display_name} clock-${direction} via ${terminal_id}`,
      payload: { worker_id: worker.id, direction, terminal_id, nfc_uid, source },
    });

    return {
      ok: true,
      worker,
      terminal,
      direction,
      site_id: terminal.site_id,
    };
  }

  function siteForContract(contract, sites) {
    const countrySites = sites.filter((s) => s.country === contract.country);
    return pick(countrySites.length ? countrySites : sites);
  }

  function synthesizeWmsAction() {
    const sites = stmts.sites.all();
    const contracts = stmts.contracts.all();
    const stock = stmts.stock.all();
    const contract = pick(contracts);
    const allowed = contract.channels.split(",").map((c) => c.trim());
    const channel = pick(allowed.filter((c) => CHANNELS.includes(c)));
    const site = siteForContract(contract, sites);
    const sku = pick(stock);
    const qty =
      channel === "wholesale"
        ? 20 + Math.floor(Math.random() * 80)
        : channel === "inbound"
          ? 50 + Math.floor(Math.random() * 100)
          : 1 + Math.floor(Math.random() * 5);
    const priority = channel === "ecommerce" ? 1 : channel === "wholesale" ? 2 : 3;
    const ts = nowIso();
    const actionId = randomUUID();
    const refPrefix = channel === "inbound" ? "ASN" : channel === "ecommerce" ? "SO" : "PO";

    stmts.insertAction.run({
      id: actionId,
      channel,
      site_id: site.id,
      customer_id: contract.customer_id,
      contract_id: contract.id,
      sku: sku.sku,
      qty,
      priority,
      reference: `${refPrefix}-${site.country}-${Math.floor(1000 + Math.random() * 9000)}`,
      created_at: ts,
    });

    const taskId = randomUUID();
    stmts.insertTask.run({
      id: taskId,
      wms_action_id: actionId,
      site_id: site.id,
      channel,
      title: channelTitle(channel, sku.sku, qty, contract.customer_name),
      status: "backlog",
      assigned_worker_id: null,
      created_at: ts,
      updated_at: ts,
    });

    if (channel === "inbound") {
      stmts.adjustInv.run({ site_id: site.id, sku: sku.sku, delta: qty, reserved_delta: 0 });
    } else {
      stmts.adjustInv.run({
        site_id: site.id,
        sku: sku.sku,
        delta: -Math.min(qty, 5),
        reserved_delta: qty,
      });
    }

    logObs({
      category: "wms",
      site_id: site.id,
      severity: priority === 1 ? "info" : "info",
      message: `WMS ${channel} action ${contract.id} → task at ${site.id}`,
      payload: {
        actionId,
        taskId,
        channel,
        customer_id: contract.customer_id,
        contract_id: contract.id,
        country: contract.country,
        sku: sku.sku,
        qty,
      },
    });

    return { actionId, taskId, channel, site_id: site.id, contract_id: contract.id };
  }

  function progressTasks() {
    const open = stmts.openTasks.all();
    if (!open.length) return [];

    const updates = [];
    for (const task of open.slice(0, 3)) {
      const onSite = stmts.clockedInAtSite.all(task.site_id);
      const ts = nowIso();

      if (task.status === "backlog") {
        const assignee = onSite.length ? pick(onSite) : null;
        stmts.updateTask.run({
          id: task.id,
          status: assignee ? "assigned" : "backlog",
          assigned_worker_id: assignee?.worker_id ?? null,
          updated_at: ts,
        });
        if (assignee) {
          logObs({
            category: "task",
            site_id: task.site_id,
            severity: "info",
            message: `Assigned "${task.title}" to ${assignee.display_name}`,
            payload: { task_id: task.id, worker_id: assignee.worker_id },
          });
          updates.push({ id: task.id, status: "assigned" });
        }
      } else if (task.status === "assigned") {
        stmts.updateTask.run({
          id: task.id,
          status: "in_progress",
          assigned_worker_id: task.assigned_worker_id,
          updated_at: ts,
        });
        updates.push({ id: task.id, status: "in_progress" });
      } else if (task.status === "in_progress" && Math.random() > 0.4) {
        stmts.updateTask.run({
          id: task.id,
          status: "done",
          assigned_worker_id: task.assigned_worker_id,
          updated_at: ts,
        });
        logObs({
          category: "task",
          site_id: task.site_id,
          severity: "info",
          message: `Completed "${task.title}"`,
          payload: { task_id: task.id },
        });
        updates.push({ id: task.id, status: "done" });
      }
    }
    return updates;
  }

  function simulateRandomClockIns() {
    const workers = stmts.workers.all();
    const results = [];
    const count = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const worker = pick(workers);
      const terminal = pick(stmts.terminalsBySite.all(worker.home_site_id));
      results.push(
        injectRfidSignal({
          terminal_id: terminal.id,
          nfc_uid: worker.nfc_uid,
          source: "auto_sim",
        }),
      );
    }
    // Occasionally inject an unknown tag to show rejection observability
    if (Math.random() < 0.15) {
      const site = pick(stmts.sites.all());
      const terminal = pick(stmts.terminalsBySite.all(site.id));
      results.push(
        injectRfidSignal({
          terminal_id: terminal.id,
          nfc_uid: "DEADBEEF000001",
          source: "auto_sim",
        }),
      );
    }
    return results;
  }

  function tick({ wmsCount = 2, progress = true, clocks = true } = {}) {
    const ticks = Number(stmts.getMeta.get("sim_ticks")?.value || 0) + 1;
    stmts.setMeta.run({ key: "sim_ticks", value: String(ticks) });

    const actions = [];
    for (let i = 0; i < wmsCount; i++) actions.push(synthesizeWmsAction());
    const clockResults = clocks ? simulateRandomClockIns() : [];
    const taskUpdates = progress ? progressTasks() : [];

    logObs({
      category: "system",
      severity: "info",
      message: `Simulation tick #${ticks}`,
      payload: {
        ticks,
        wms_actions: actions.length,
        clock_events: clockResults.length,
        task_updates: taskUpdates.length,
      },
    });

    return { ticks, actions, clockResults, taskUpdates };
  }

  return {
    injectRfidSignal,
    synthesizeWmsAction,
    progressTasks,
    tick,
  };
}
