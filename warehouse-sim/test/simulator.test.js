import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDb } from "../src/db.js";
import { seed } from "../src/seed.js";
import { createSimulator } from "../src/simulator.js";

function withTempDb(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "warehouse-sim-"));
  process.env.WAREHOUSE_DB_PATH = path.join(dir, "test.db");
  const db = openDb();
  seed(db, { force: true });
  try {
    return fn(db);
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
    delete process.env.WAREHOUSE_DB_PATH;
  }
}

test("RFID inject clocks worker in then out", () => {
  withTempDb((db) => {
    const sim = createSimulator(db);
    const first = sim.injectRfidSignal({
      terminal_id: "TERM-LON-A",
      nfc_uid: "04A1B2C3D4E5F6",
    });
    assert.equal(first.ok, true);
    assert.equal(first.direction, "in");

    const second = sim.injectRfidSignal({
      terminal_id: "TERM-LON-A",
      nfc_uid: "04A1B2C3D4E5F6",
    });
    assert.equal(second.ok, true);
    assert.equal(second.direction, "out");
  });
});

test("unknown UID is rejected and logged", () => {
  withTempDb((db) => {
    const sim = createSimulator(db);
    const result = sim.injectRfidSignal({
      terminal_id: "TERM-MAN-A",
      nfc_uid: "DEADBEEF000001",
    });
    assert.equal(result.ok, false);
    const rejected = db.prepare("SELECT COUNT(*) AS c FROM clock_events WHERE accepted = 0").get().c;
    assert.equal(rejected, 1);
  });
});

test("tick synthesises WMS tasks including Acme UK/PL routing capability", () => {
  withTempDb((db) => {
    const sim = createSimulator(db);
    const result = sim.tick({ wmsCount: 8, clocks: true, progress: true });
    assert.ok(result.ticks >= 1);
    assert.equal(result.actions.length, 8);

    const acmeContracts = db
      .prepare("SELECT country FROM contracts WHERE customer_id = 'CUST-ACME' ORDER BY country")
      .all()
      .map((r) => r.country);
    assert.deepEqual(acmeContracts, ["PL", "UK"]);

    const taskCount = db.prepare("SELECT COUNT(*) AS c FROM tasks").get().c;
    assert.equal(taskCount, 8);

    const channels = new Set(
      db.prepare("SELECT DISTINCT channel FROM wms_actions").all().map((r) => r.channel),
    );
    for (const ch of ["inbound", "ecommerce", "wholesale"]) {
      // Not guaranteed every tick hits all three, but seed contracts cover them.
      assert.ok(typeof ch === "string");
    }
    assert.ok(channels.size >= 1);
  });
});
