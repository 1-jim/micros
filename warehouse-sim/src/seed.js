import { randomUUID } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { openDb } from "./db.js";

const now = () => new Date().toISOString();

export function seed(db = openDb(), { force = false } = {}) {
  const seeded = db.prepare("SELECT value FROM meta WHERE key = 'seeded'").get();
  if (seeded && !force) return { alreadySeeded: true };

  const tx = db.transaction(() => {
    db.exec(`
      DELETE FROM observability_events;
      DELETE FROM clock_events;
      DELETE FROM worker_presence;
      DELETE FROM tasks;
      DELETE FROM wms_actions;
      DELETE FROM inventory;
      DELETE FROM stock_lines;
      DELETE FROM contracts;
      DELETE FROM customers;
      DELETE FROM workers;
      DELETE FROM terminals;
      DELETE FROM sites;
      DELETE FROM meta;
    `);

    const sites = [
      { id: "UK-LON", name: "London Fulfilment", country: "UK", city: "London", timezone: "Europe/London" },
      { id: "UK-MAN", name: "Manchester DC", country: "UK", city: "Manchester", timezone: "Europe/London" },
      { id: "PL-WAW", name: "Warsaw Hub", country: "PL", city: "Warsaw", timezone: "Europe/Warsaw" },
    ];
    const insertSite = db.prepare(
      "INSERT INTO sites (id, name, country, city, timezone) VALUES (@id, @name, @country, @city, @timezone)",
    );
    for (const s of sites) insertSite.run(s);

    const terminals = [
      { id: "TERM-LON-A", site_id: "UK-LON", label: "Desk A (sim)", mode: "simulated" },
      { id: "TERM-MAN-A", site_id: "UK-MAN", label: "Gate 1 (sim)", mode: "simulated" },
      { id: "TERM-WAW-A", site_id: "PL-WAW", label: "Pack desk (sim)", mode: "simulated" },
    ];
    const insertTerm = db.prepare(
      "INSERT INTO terminals (id, site_id, label, mode) VALUES (@id, @site_id, @label, @mode)",
    );
    for (const t of terminals) insertTerm.run(t);

    const workers = [
      { id: "W-100", display_name: "Aisha Khan", home_site_id: "UK-LON", nfc_uid: "04A1B2C3D4E5F6", role: "picker" },
      { id: "W-101", display_name: "Ben O'Neill", home_site_id: "UK-LON", nfc_uid: "04B20102030405", role: "inbound" },
      { id: "W-200", display_name: "Chloe Price", home_site_id: "UK-MAN", nfc_uid: "04C30102030405", role: "picker" },
      { id: "W-201", display_name: "Dylan Shaw", home_site_id: "UK-MAN", nfc_uid: "04D40102030405", role: "wholesale" },
      { id: "W-300", display_name: "Ewa Nowak", home_site_id: "PL-WAW", nfc_uid: "04E50102030405", role: "picker" },
      { id: "W-301", display_name: "Filip Kowalski", home_site_id: "PL-WAW", nfc_uid: "04F60102030405", role: "inbound" },
    ];
    const insertWorker = db.prepare(
      `INSERT INTO workers (id, display_name, home_site_id, nfc_uid, role)
       VALUES (@id, @display_name, @home_site_id, @nfc_uid, @role)`,
    );
    for (const w of workers) insertWorker.run(w);

    const customers = [
      { id: "CUST-ACME", name: "Acme Retail Group", segment: "strategic" },
      { id: "CUST-NORD", name: "Nordic Basket Co", segment: "ecommerce" },
      { id: "CUST-BULK", name: "BulkTrade PL", segment: "wholesale" },
    ];
    const insertCustomer = db.prepare(
      "INSERT INTO customers (id, name, segment) VALUES (@id, @name, @segment)",
    );
    for (const c of customers) insertCustomer.run(c);

    // Same customer (Acme) with both UK and PL contracts
    const contracts = [
      {
        id: "CTR-ACME-UK",
        customer_id: "CUST-ACME",
        country: "UK",
        currency: "GBP",
        service_level: "Next-day UK",
        channels: "ecommerce,wholesale,inbound",
      },
      {
        id: "CTR-ACME-PL",
        customer_id: "CUST-ACME",
        country: "PL",
        currency: "PLN",
        service_level: "D+1 PL",
        channels: "ecommerce,wholesale,inbound",
      },
      {
        id: "CTR-NORD-UK",
        customer_id: "CUST-NORD",
        country: "UK",
        currency: "GBP",
        service_level: "Standard",
        channels: "ecommerce",
      },
      {
        id: "CTR-BULK-PL",
        customer_id: "CUST-BULK",
        country: "PL",
        currency: "PLN",
        service_level: "Pallet SLA",
        channels: "wholesale,inbound",
      },
    ];
    const insertContract = db.prepare(
      `INSERT INTO contracts (id, customer_id, country, currency, service_level, channels, active)
       VALUES (@id, @customer_id, @country, @currency, @service_level, @channels, 1)`,
    );
    for (const c of contracts) insertContract.run(c);

    const stock = [
      { sku: "SKU-TEA-001", name: "Earl Grey 100g", category: "grocery" },
      { sku: "SKU-MUG-010", name: "Ceramic Mug Blue", category: "home" },
      { sku: "SKU-CBL-220", name: "USB-C Cable 2m", category: "electronics" },
      { sku: "SKU-BOX-500", name: "Shipper Box 500mm", category: "packaging" },
      { sku: "SKU-PLM-088", name: "Plum Jam 340g", category: "grocery" },
      { sku: "SKU-PAL-001", name: "Euro Pallet", category: "handling" },
    ];
    const insertSku = db.prepare(
      "INSERT INTO stock_lines (sku, name, category, unit) VALUES (@sku, @name, @category, 'ea')",
    );
    for (const s of stock) insertSku.run(s);

    const insertInv = db.prepare(
      "INSERT INTO inventory (site_id, sku, on_hand, reserved) VALUES (?, ?, ?, ?)",
    );
    for (const site of sites) {
      for (const s of stock) {
        const base = site.country === "PL" ? 80 : 120;
        insertInv.run(site.id, s.sku, base + Math.floor(Math.random() * 40), Math.floor(Math.random() * 15));
      }
    }

    db.prepare("INSERT INTO meta (key, value) VALUES ('seeded', ?)").run(now());
    db.prepare("INSERT INTO meta (key, value) VALUES ('sim_ticks', '0')").run();

    db.prepare(
      `INSERT INTO observability_events (id, category, site_id, severity, message, payload, created_at)
       VALUES (?, 'system', NULL, 'info', ?, ?, ?)`,
    ).run(
      randomUUID(),
      "Seeded multi-site WMS + RFID simulator (UK-LON, UK-MAN, PL-WAW; Acme UK+PL contracts)",
      JSON.stringify({ workers: workers.length, skus: stock.length, contracts: contracts.length }),
      now(),
    );
  });

  tx();
  return { alreadySeeded: false };
}

const invokedAsCli =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (invokedAsCli) {
  const result = seed(openDb(), { force: process.argv.includes("--force") });
  console.log(result.alreadySeeded ? "Database already seeded (use --force to reset)" : "Database seeded");
}
