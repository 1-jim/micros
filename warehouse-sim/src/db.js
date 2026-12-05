import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
const dbPath = process.env.WAREHOUSE_DB_PATH || path.join(dataDir, "warehouse.db");

export function openDb() {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sites (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      city TEXT NOT NULL,
      timezone TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS terminals (
      id TEXT PRIMARY KEY,
      site_id TEXT NOT NULL REFERENCES sites(id),
      label TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'simulated'
    );

    CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      home_site_id TEXT NOT NULL REFERENCES sites(id),
      nfc_uid TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      segment TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contracts (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES customers(id),
      country TEXT NOT NULL,
      currency TEXT NOT NULL,
      service_level TEXT NOT NULL,
      channels TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS stock_lines (
      sku TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      unit TEXT NOT NULL DEFAULT 'ea'
    );

    CREATE TABLE IF NOT EXISTS inventory (
      site_id TEXT NOT NULL REFERENCES sites(id),
      sku TEXT NOT NULL REFERENCES stock_lines(sku),
      on_hand INTEGER NOT NULL DEFAULT 0,
      reserved INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (site_id, sku)
    );

    CREATE TABLE IF NOT EXISTS wms_actions (
      id TEXT PRIMARY KEY,
      channel TEXT NOT NULL,
      site_id TEXT NOT NULL REFERENCES sites(id),
      customer_id TEXT REFERENCES customers(id),
      contract_id TEXT REFERENCES contracts(id),
      sku TEXT NOT NULL REFERENCES stock_lines(sku),
      qty INTEGER NOT NULL,
      priority INTEGER NOT NULL DEFAULT 3,
      reference TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      wms_action_id TEXT NOT NULL REFERENCES wms_actions(id),
      site_id TEXT NOT NULL REFERENCES sites(id),
      channel TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      assigned_worker_id TEXT REFERENCES workers(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clock_events (
      id TEXT PRIMARY KEY,
      terminal_id TEXT NOT NULL REFERENCES terminals(id),
      site_id TEXT NOT NULL REFERENCES sites(id),
      worker_id TEXT REFERENCES workers(id),
      nfc_uid TEXT NOT NULL,
      direction TEXT NOT NULL,
      source TEXT NOT NULL,
      accepted INTEGER NOT NULL,
      detail TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS observability_events (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      site_id TEXT,
      severity TEXT NOT NULL,
      message TEXT NOT NULL,
      payload TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS worker_presence (
      worker_id TEXT PRIMARY KEY REFERENCES workers(id),
      site_id TEXT NOT NULL REFERENCES sites(id),
      status TEXT NOT NULL,
      since TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export { dbPath };
