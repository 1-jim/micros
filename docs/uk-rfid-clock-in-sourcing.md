# UK 13.56 MHz RFID Clock-In Sourcing Guide

**Verified:** 5 December 2026 (Europe/London)  
**Target setup:** 30-pin ELEGOO ESP32 (3.3V GPIO) + M5Stack Unit RFID2 (WS1850S, I2C `0x28`, HY2.0-4P) + NTAG203 ISO/IEC 14443 Type A tags  
**Also available:** Raspberry Pi Pico, Raspberry Pi 4  

Stock and GBP prices were checked on live product pages. Prefer The Pi Hut / specialist UK NFC sellers for returnable maker stock. Re-check stock before ordering—several items had low remaining units.

## Hardware rules (apply to every option)

1. **Solderless only** — items that need header soldering or cable modification are flagged.
2. **3.3V logic** — never feed 5V into ESP32 GPIO. RFID2 and recommended modules run at 3.3V logic on I2C/SPI as noted.
3. **RF keep-out** — keep metal clear of reader coils and tags (including metal keyrings against the coil face).
4. **UID strategy** — for clock-in, prefer reading the permanent UID. NTAG203/213/215 use 7-byte UIDs; MIFARE Classic S50 often uses 4-byte UIDs. Treat chip families as distinct worker identity formats in firmware.

---

## Option A — Expand Existing RFID2 Setup (recommended first buy)

Stay on the working RFID2 + ESP32 path. Add multi-worker tags/fobs and solderless Grove/HY2.0-to-Dupont leads so the Unit plugs cleanly onto the 30-pin ESP32 without soldering.

### Bill of materials

| Item | Retailer | Price (incl. VAT) | Stock | Link | Notes |
| --- | --- | ---: | --- | --- | --- |
| M5Stack Grove2Dupont Conversion Cable 20cm (5 pairs) | The Pi Hut | £4.10 | **In stock** | [Product](https://thepihut.com/products/m5stack-grove2dupont-conversion-cable-20cm-10-cables-5-pairs) | HY2.0-4P male → Dupont male/female. Best fit for RFID2 ↔ ESP32 header pins. Fully solderless. |
| Grove Female Jumper → Grove 4-pin (5 pack) | The Pi Hut | £3.20 | **Only 4 left** | [Product](https://thepihut.com/products/grove-4-pin-female-jumper-to-grove-4-pin-conversion-cables-5-pack) | Alternative if ESP32 pins are male headers; female Dupont end seats on pins. |
| Grove Male Jumper → Grove (5 pack) | The Pi Hut | £1.80 | **In stock** | [Product](https://thepihut.com/products/grove-4-pin-male-jumper-to-grove-4-pin-conversion-cable-5-pcs-per-pack) | For breadboard or female sockets. |
| RPi Jumper Wires 10pk Male/Female 150mm | The Pi Hut | £1.50 | **In stock** | [Product](https://thepihut.com/products/rpi-jumper-wires-10pk-male-female-150mm) | Spares for OLED / I2C breakouts. |
| NTAG203 Clear Keychain Fob | The Pi Hut | £2.90 | **Only 5 left** | [Product](https://thepihut.com/products/ntag203-13-56mhz-rfid-nfc-clear-keychain-fob) | Same family as existing NTAG203; 7-byte UID; ~144 B EEPROM. Ideal “worker fob”. |
| NTAG203 Card | The Pi Hut | £2.90 | **Only 8 left** | [Product](https://thepihut.com/products/13-56mhz-rfid-nfc-card-ntag203-chip) | Credit-card form factor for desk testing. |
| Micro NFC Transponder (NTAG213, listed as NTAG203) | The Pi Hut | £2.90 | **Only 14 left** | [Product](https://thepihut.com/products/micro-nfc-rfid-transponder-ntag203-13-56mhz) | Tiny antenna—hold hard against coil. Useful as a 5th “edge case” worker tag. |
| White Pear ABS NTAG213 Key Fob | ZipNFC (UK) | £0.54 each | **16 in UK stock** | [Product](https://zipnfc.com/nfc-tag-keyfob-white-abs-nxp-ntag213.html) | Cheapest multi-worker NTAG213 fobs; ISO14443A / Type 2; successor to NTAG203. |
| 10× NTAG215 Keyfobs | PAC Supplies (UK) | £9.99 / 10 | **In stock** | [Product](https://pacsupplies.co.uk/ntag-215-keyfobs) | Bulk worker pack (~£1.00 each). Larger user memory than NTAG213; still 13.56 MHz Type A. |
| NTAG215 Access Card | KSEC (UK) | £1.99 | **29 in stock** | [Product](https://labs.ksec.co.uk/product/ntag215-13-56mhz/) | PVC ID1 card; 7-byte UID; 504 B user memory. |
| DFRobot RFID Card (13.56 MHz, ~1 KB MIFARE) | The Pi Hut | £1.80 | **Only 9 left** | [Product](https://thepihut.com/products/rfid-card-13-56mhz) | MIFARE Classic-style; RFID2 supports MIFARE. Expect **4-byte** UID vs NTAG 7-byte. |
| DFRobot NFC Tag Round (MIFARE S50) | The Pi Hut | £1.90 | **Only 5 left** | [Product](https://thepihut.com/products/nfc-tag-round) | Key-tag form; same MIFARE caveat as above. |

### Suggested Option A cart (multi-worker, solderless)

| Qty | Item | Est. |
| ---: | --- | ---: |
| 1 | Grove2Dupont 20cm (5 pairs) | £4.10 |
| 1 | Male/Female jumper 10pk | £1.50 |
| 3 | NTAG203 Clear Keychain Fob (or ZipNFC NTAG213 ×5–10 for cheaper scale) | £8.70 (or ~£2.70–£5.40 via ZipNFC) |
| 2 | NTAG203 Card **or** KSEC NTAG215 Card ×2 | £5.80 / £3.98 |
| **Optional bulk** | PAC 10× NTAG215 keyfobs | £9.99 |

**Indicative total (lean cart):** ~£15–£25  
**Indicative total (with 10-pack fobs):** ~£25–£35

### Wiring / compatibility notes

- RFID2 already ships with an HY2.0-4P cable. Use **Grove2Dupont female Dupont ends** onto ESP32 male pins (or male Dupont into female headers / breadboard).
- Typical Grove/M5Stack I2C colouring: **yellow SCL, white SDA, red 3.3V, black GND**. Confirm against your ELEGOO ESP32 pinout (usually GPIO 22 = SCL, GPIO 21 = SDA).
- Power RFID2 from **3.3V only**.
- Keep the Unit coil away from the ESP32 USB metal shell and large ground pours for stable reads (<20 mm range).

---

## Option B — Ultra-Low-Cost Spare / Backup Reader Kit

Primary recommendation: buy a **second M5Stack RFID2**—same I2C address, same cable, zero new libraries. Low-cost RC522 kits exist but almost always need soldering headers.

### Preferred solderless spare

| Item | Retailer | Price | Stock | Link | Notes |
| --- | --- | ---: | --- | --- | --- |
| M5Stack RFID Unit 2 (WS1850S) | The Pi Hut | £4.50 | **In stock** | [Product](https://thepihut.com/products/m5stack-rfid-unit-2-ws1850s) | Includes HY2.0-4P cable. Drop-in spare for existing firmware (`0x28`). Fully plug-and-play. |

### Solderless PN532 alternative (premium, plug cable)

| Item | Retailer | Price | Stock | Link | Notes |
| --- | --- | ---: | --- | --- | --- |
| Gravity: UART & I2C NFC Module (PN532) | The Pi Hut | £27.40 | **Only 4 left** | [Product](https://thepihut.com/products/gravity-uart-i2c-nfc-module) | Gravity PH2.0-4P cable included. Logic **0–3.3V**. I2C address `0x48` (not `0x28`). Needs different library/driver than RFID2. Longer PCB antenna. |

### Pi-path solderless PN532 (uses your Pi 4)

| Item | Retailer | Price | Stock | Link | Notes |
| --- | --- | ---: | --- | --- | --- |
| Waveshare NFC HAT for Raspberry Pi (PN532) | The Pi Hut | £19.40 | **Only 5 left** | [Product](https://thepihut.com/products/nfc-hat-for-raspberry-pi-pn532) | Stacks on Pi 4 40-pin header (solderless HAT). Also exposes breakout pins for STM32/Arduino-style wiring. Ships with 1× MIFARE Classic 1K card. Not a drop-in ESP32 HY2.0 unit. |

### Low-cost RC522 / generic PN532 — soldering flags

| Item | Retailer | Price | Stock | Link | Solderless? |
| --- | --- | ---: | --- | --- | --- |
| RFID RC522 kit (module + card + keyfob + loose headers) | Makers Hut (Cardiff) | £3.99 | **In stock** | [Product](https://makers-hut.com/product/rfid-module-rc522-kits-s50-13-56-mhz-6cm-with-tags-spi-write-read-for-arduino/) | **No** — includes breakaway straight/90° pins; headers typically need soldering. 3.3V only; SPI wiring. |
| RC522 kit with optional soldered headers | buyhere22 (UK) | £5.99 | Listed in stock; choose header option at order | [Product](https://buyhere22.co.uk/product/rfid-rc522-rfid-kit-reader-writer-mfrc522-ic-card-keyfob-new-uk-stock-uk-seller) | **Only if you select “straight/right-angle soldered on”.** Loose-header variants need soldering. Not 5V tolerant. |
| 3× PN532 V3 kit (+ cards/fobs + bent pins) | Amazon UK (DorheaEU) | £15.99 | **In stock** | [Product](https://www.amazon.co.uk/Module-Communication-Reader-Raspberry-Smartphone/dp/B0B3JBJ7JF) | **Headers usually need soldering** (12P bent male pins included). Mode DIP switches for I2C/SPI/HSU. SPI is 3.3V TTL; watch level notes for I2C/UART. |

### Suggested Option B cart

| Path | Items | Est. |
| --- | --- | ---: |
| **B1 — Best solderless spare** | 1× RFID2 | **£4.50** |
| **B2 — Stronger PN532 on ESP32** | 1× Gravity PN532 (+ existing Grove/Dupont leads from A) | **£27.40** |
| **B3 — Pi 4 backup reader** | 1× Waveshare PN532 HAT | **£19.40** |
| **B4 — Cheapest (soldering)** | 1× Makers Hut RC522 kit | **£3.99** (flagged) |

---

## Option C — Desk Terminal Add-Ons (display + optional Pi reader path)

Add a small I2C OLED for clock-in/out status on the desk unit. Optionally use the Pi 4 + PN532 HAT as a parallel reader host.

### Displays (ESP32-friendly)

| Item | Retailer | Price | Stock | Link | Notes |
| --- | --- | ---: | --- | --- | --- |
| 0.96" OLED 128×64 (SSD1306, I2C) | The Pi Hut | £4.00 | **In stock** | [Product](https://thepihut.com/products/0-96-oled-display-module-128x64) | **Pins pre-soldered**; breadboard + Dupont. Address typically `0x3C`. Power from **3.3V**. Check pin order silk before wiring. |
| Gravity: I2C OLED 128×64 | The Pi Hut | £13.70 | **Only 5 left** | [Product](https://thepihut.com/products/gravity-i2c-oled-128x64-display) | Includes Gravity PH2.0 cable. 3.3–5V. Plug-and-play with Gravity/Dupont adapter from Option A. |
| Fermion 0.96" OLED I2C/SPI | The Pi Hut | £13.80 | **Only 1 left** | [Product](https://thepihut.com/products/fermion-monochrome-0-96-128x64-i2c-spi-oled-display) | **Flag:** includes 2.54 mm header that may need soldering if not pre-fitted. Prefer the £4 pre-soldered OLED for solderless. |

### Desk-terminal companion parts

Reuse Option A cables. Share the ESP32 I2C bus: RFID2 at `0x28` + OLED at `0x3C` (confirm with an I2C scanner).

### Suggested Option C cart

| Qty | Item | Est. |
| ---: | --- | ---: |
| 1 | Pre-soldered 0.96" OLED | £4.00 |
| 1 | Grove2Dupont (if not already buying A) | £4.10 |
| Optional | Waveshare PN532 HAT for Pi 4 dual-reader experiments | £19.40 |

**Indicative total (ESP32 desk UI only):** ~£8–£9  
**With Pi HAT path:** ~£27–£28

---

## Out of stock / skip (checked Dec 5, 2026)

Do not rely on these for this order cycle:

| Item | Retailer | Status |
| --- | --- | --- |
| NTAG213 sewable button | The Pi Hut | Sold out |
| NTAG203 sticker | The Pi Hut | Sold out |
| M5Stack 13.56 MHz RFID Cards (5-pack) | The Pi Hut | Out of stock |
| Adafruit PN532 breakout v1.6 | The Pi Hut / Pimoroni | Sold out / out of stock |
| Grove NFC (PN532) | The Pi Hut | Out of stock |
| Pimoroni Arduino-compatible RC522 module | Pimoroni | Out of stock |
| Soldered Electronics Qwiic 0.96" OLED | The Pi Hut | Out of stock |

---

## Recommended purchase path

1. **Start with Option A** — Grove2Dupont + a mixed set of NTAG203/213/215 fobs and cards so you can simulate several workers on the existing RFID2.
2. **Add Option B1** (£4.50 spare RFID2) if you want a hot-swap reader without rewriting drivers.
3. **Add Option C’s £4 OLED** when you want on-desk “Clocked IN / OUT” feedback.
4. Only buy RC522 / generic PN532 pin-header kits if you accept soldering or explicitly order pre-soldered headers.

### Quick compatibility matrix

| Part | ESP32 3.3V | Solderless | Drop-in RFID2 firmware | Form |
| --- | :---: | :---: | :---: | --- |
| Existing RFID2 | Yes | Yes (HY2.0) | Yes (`0x28`) | Unit |
| Spare RFID2 | Yes | Yes | Yes | Unit |
| Gravity PN532 | Yes (0–3.3V logic) | Yes (Gravity cable) | No (`0x48`) | Module |
| Waveshare PN532 HAT | Via breakout / better on Pi 4 | HAT on Pi | No | HAT |
| RC522 kits | Yes (3.3V only) | Usually **no** | No (SPI) | PCB |
| NTAG203/213/215 tags | N/A (passive) | N/A | Yes (UID read) | Card/fob |
| MIFARE Classic cards | N/A | N/A | Yes (different UID length) | Card/tag |
| Pre-soldered SSD1306 OLED | Yes | Yes | N/A (I2C `0x3C`) | Display |

---

## Shipping notes

- **The Pi Hut** — UK maker retailer; standard UK shipping; good for combining RFID2, cables, OLED, Gravity PN532, Waveshare HAT in one basket.
- **ZipNFC / PAC Supplies / KSEC** — specialist NFC tag sellers; useful for cheap multi-worker NTAG213/215 packs when Pi Hut NTAG203 stock is low.
- **Makers Hut** — Cardiff, free UK delivery (Royal Mail 48 tracked) on the RC522 kit page; soldering required for headers.
- **Amazon UK** — faster fulfilment on PN532 multipacks; verify seller and expect header soldering unless stated pre-soldered.
