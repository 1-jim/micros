# UK 13.56 MHz RFID Clock-In Sourcing Guide

**Verified:** 5 December 2026 (Europe/London)  
**Target setup:** 30-pin ELEGOO ESP32 (3.3V GPIO) + M5Stack Unit RFID2 (WS1850S, I2C `0x28`, HY2.0-4P) + NTAG203 ISO/IEC 14443 Type A tags  

Stock and GBP prices were checked on live product pages. Prefer The Pi Hut / specialist UK NFC sellers for returnable maker stock. Re-check stock before ordering—several items had low remaining units.

## Already on hand (from your photos + stated kit)

| Item | Role in clock-in terminal | Notes |
| --- | --- | --- |
| 30-pin ELEGOO ESP32 | Primary MCU (stated) | 3.3V GPIO logic |
| M5Stack Unit RFID2 (WS1850S) + HY2.0-4P | Tag reader (stated) | I2C `0x28`; needs Grove→Dupont to mate with bare ESP32 pins |
| NTAG203 tags (7-byte UID) | Existing worker credentials (stated) | Need more for multi-worker tests |
| Adafruit **MatrixPortal S3** (ESP32-S3) | High-visibility desk display host | USB-C; onboard HUB75; STEMMA QT/I2C available for RFID2 with adapter |
| Waveshare **P2.5 64×64** RGB matrix (`P2.5-2020-32S-64X64-S2`) | Large status panel | HUB75 JIN/JOUT; 5V power hungry — use MatrixPortal power path, not ESP32 GPIO pins for panel VCC |
| **8×32** LED dot matrix (+ F–F Dupont lead in bag) | Compact scrolling status strip | Typically MAX7219 SPI; good low-power desk readout vs RGB panel |
| **PIR** motion sensor (Fresnel dome, in anti-static bag) | Wake / approach detect | Saves display power; check 3.3V vs 5V module before wiring to ESP32 GPIO |
| Raspberry Pi **Pico H** on breadboard | Alternate MCU / UI mock | Pre-soldered headers; green + red tactile buttons + indicator already wired (solderless) |
| Raspberry Pi **4** | Optional host / PN532 HAT path (stated) | Use with Waveshare PN532 HAT from Option B/C if desired |
| ELEGOO **male–male** jumper box | Breadboard wiring | Enough for Pico UI and general Dupont work |
| Rainbow **female–female** jumper pack | Module-to-header links | Useful once Grove→Dupont gives you Dupont ends |

**Implication:** do **not** buy another OLED for Option C unless you specifically want a tiny status screen. Prefer MatrixPortal S3 + 64×64 for “wall/desk glanceable” feedback, or the 8×32 strip for a low-power Pico/ESP32 desk unit. The main purchase gap remains **multi-worker tags** + **Grove/HY2.0→Dupont** for RFID2.

## Hardware rules (apply to every option)

1. **Solderless only** — items that need header soldering or cable modification are flagged.
2. **3.3V logic** — never feed 5V into ESP32 / MatrixPortal S3 / Pico GPIO. RFID2 runs at 3.3V. RGB panel **power** is 5V on its own terminals — that is supply power, not logic into MCU pins.
3. **RF keep-out** — keep metal clear of reader coils and tags (including metal keyrings against the coil face).
4. **UID strategy** — for clock-in, prefer reading the permanent UID. NTAG203/213/215 use 7-byte UIDs; MIFARE Classic S50 often uses 4-byte UIDs. Treat chip families as distinct worker identity formats in firmware.

---

## Option A — Expand Existing RFID2 Setup (recommended first buy)

Stay on the working RFID2 path. You already have M–M and F–F Dupont packs, so prioritise a **Grove/HY2.0→Dupont** adapter plus multi-worker tags. Wire RFID2 to the ELEGOO ESP32 **or** to MatrixPortal S3 STEMMA QT / I2C (with the same Grove→Dupont or a STEMMA QT–Grove cable if preferred).

### Bill of materials

| Item | Retailer | Price (incl. VAT) | Stock | Link | Notes |
| --- | --- | ---: | --- | --- | --- |
| M5Stack Grove2Dupont Conversion Cable 20cm (5 pairs) | The Pi Hut | £4.10 | **In stock** | [Product](https://thepihut.com/products/m5stack-grove2dupont-conversion-cable-20cm-10-cables-5-pairs) | HY2.0-4P male → Dupont male/female. Best fit for RFID2 ↔ ESP32 header pins. Fully solderless. |
| Grove Female Jumper → Grove 4-pin (5 pack) | The Pi Hut | £3.20 | **Only 4 left** | [Product](https://thepihut.com/products/grove-4-pin-female-jumper-to-grove-4-pin-conversion-cables-5-pack) | Alternative if ESP32 pins are male headers; female Dupont end seats on pins. |
| Grove Male Jumper → Grove (5 pack) | The Pi Hut | £1.80 | **In stock** | [Product](https://thepihut.com/products/grove-4-pin-male-jumper-to-grove-4-pin-conversion-cable-5-pcs-per-pack) | For breadboard or female sockets. |
| RPi Jumper Wires 10pk Male/Female 150mm | The Pi Hut | £1.50 | **In stock** | [Product](https://thepihut.com/products/rpi-jumper-wires-10pk-male-female-150mm) | Optional — you already have ELEGOO M–M and rainbow F–F packs. |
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
| 3–5 | ZipNFC NTAG213 fobs **or** 3× Pi Hut NTAG203 fobs | ~£1.60–£8.70 |
| 2 | NTAG203 / NTAG215 cards | ~£4–£6 |
| **Optional bulk** | PAC 10× NTAG215 keyfobs | £9.99 |
| Skip | Extra Dupont packs | Already on hand |

**Indicative total (lean cart):** ~£10–£20  
**Indicative total (with 10-pack fobs):** ~£20–£30

### NFC stickers (adhesive worker IDs)

Pi Hut’s Adafruit NTAG203 sticker is **sold out**. Use specialist UK NFC shops for volume stickers — best for badge backs, phone cases (non-metal), lanyard cards, and “worker station” labels.

| Item | Chip | Price | Stock | Link | Surface / notes |
| --- | --- | ---: | --- | --- | --- |
| 25 mm clear wet-inlay sticker | NTAG213 | **£0.24** each | **~42,096 UK** | [ZipNFC](https://zipnfc.com/25mm-nfc-sticker-clear-wet-inlay-pet-ntag213.html) | Best cheap multi-worker sticker; thin PET; **not for metal** |
| 25 mm white PVC “circus” sticker | NTAG215 | **£0.36** each | **~2,923 UK** | [ZipNFC](https://zipnfc.com/nfc-sticker-25mm-circus-white-pvc-front-ntag215.html) | Tougher PVC face; longer memory; **not for metal** |
| Anti-metal 30 mm round sticker | NTAG213 | **£0.54** each | **~6,889 UK** | [ZipNFC](https://zipnfc.com/nfc-sticker-anti-metal-ntag213-white-pvc-30mm-round.html) | Ferrite backing — OK on metal desks / laptop lids |
| Anti-metal 25×38 mm sticker | NTAG213 | **£0.49** each | **~8,292 UK** | [ZipNFC](https://zipnfc.com/nfc-sticker-anti-metal-ntag213-rectangle-white-pvc.html) | Rectangular; on-metal |
| Anti-metal 18 mm round | NTAG213 | **£0.54** each | **~3,357 UK** | [ZipNFC](https://zipnfc.com/nfc-sticker-anti-metal-ntag213-18mm-round-white-pvc.html) | Small; shorter range on metal |
| Anti-metal 35 mm square | NTAG213 | **£0.54** each | **~3,870 UK** | [ZipNFC](https://zipnfc.com/35mm-square-nfc-sticker-anti-metal-nxp-ntag213.html) | Larger antenna on metal |
| 10× NTAG215 25 mm black stickers | NTAG215 | **£7.99** / 10 | **In stock** | [PAC Supplies](https://pacsupplies.co.uk/10-x-ntag-215-25mm-black-stickers-AMIBO-amibo-powersave-rfid-nfc) | Handy 10-pack (~£0.80 each) |
| 25× NTAG215 anti-metal stickers | NTAG215 | **£19.99** / 25 | **In stock** | [PAC Supplies](https://pacsupplies.co.uk/25-x-ntag-anti-metal-215-stickers-25mm-nfc-phone-nxp-rfid-ntag-215-ntag215) | Bulk on-metal (~£0.80 each) |
| 100× NTAG215 25 mm stickers | NTAG215 | **£49.99** / 100 | **In stock** | [PAC Supplies](https://pacsupplies.co.uk/100-x-ntag-215-stickers-25mm-nfc-stickers-distributor-13.56mhz-payment) | Only if you need large fleet (~£0.50 each) |
| Adafruit NTAG203 sticker | NTAG203 | £2.90 | **Sold out** | [The Pi Hut](https://thepihut.com/products/13-56mhz-rfid-nfc-sticker-ntag203-tag) | Skip this cycle |

**Sticker tip:** for clock-in worker IDs, buy **10× clear NTAG213 (£2.40)** or **PAC 10× black NTAG215 (£7.99)**. Use anti-metal variants only if sticking to metal trays, badge clips, or laptop lids.

### Wiring / compatibility notes

- RFID2 already ships with an HY2.0-4P cable. Use **Grove2Dupont female Dupont ends** onto ESP32 / Pico male pins (or male Dupont into female headers / breadboard).
- Typical Grove/M5Stack I2C colouring: **yellow SCL, white SDA, red 3.3V, black GND**. Confirm against your ELEGOO ESP32 pinout (usually GPIO 22 = SCL, GPIO 21 = SDA). On MatrixPortal S3, prefer STEMMA QT I2C + adapter if available.
- Power RFID2 from **3.3V only**.
- Keep the Unit coil away from USB metal shells, the 64×64 frame, and large ground pours for stable reads (<20 mm range).

---

## Option B — Readers (spare / backup / alternate)

Primary recommendation: buy a **second M5Stack RFID2**—same I2C address, same cable, zero new libraries. Expand with PN532 / USB desktop readers if you want a second protocol path or PC-side tag tooling.

### Reader comparison (verified UK)

| Path | Item | Price | Stock | Solderless? | Fits your stack | Link |
| --- | --- | ---: | --- | --- | --- | --- |
| **B1 preferred** | M5Stack RFID Unit 2 (WS1850S) | £4.50 | **In stock** | **Yes** (HY2.0) | Drop-in ESP32 / MatrixPortal I2C `0x28` | [Pi Hut](https://thepihut.com/products/m5stack-rfid-unit-2-ws1850s) |
| **B2** | Gravity UART & I2C NFC (PN532) | £27.40 | **Only 4 left** | **Yes** (Gravity PH2.0) | ESP32 I2C `0x48`; longer antenna; new driver | [Pi Hut](https://thepihut.com/products/gravity-uart-i2c-nfc-module) |
| **B3** | Waveshare PN532 NFC HAT | £19.40 | **Only 5 left** | **Yes** on Pi 4 HAT | Uses your Pi 4; breakout pins for MCU experiments | [Pi Hut](https://thepihut.com/products/nfc-hat-for-raspberry-pi-pn532) |
| **B4 USB desk** | ACR122U-style USB NFC reader | £20.79 | **In stock** (Amazon) | **Yes** (USB plug) | PC/laptop UID check & sticker encode — **not** ESP32 GPIO | [Amazon UK](https://www.amazon.co.uk/ACR122U-Reader-Writer-Software-Contactless/dp/B0BQC9NL64) |
| **B5 cheapest** | RC522 kit + loose headers | £3.99 | **In stock** | **No** (solder headers) | SPI 3.3V only; includes card+fob | [Makers Hut](https://makers-hut.com/product/rfid-module-rc522-kits-s50-13-56-mhz-6cm-with-tags-spi-write-read-for-arduino/) |
| **B5 alt** | RC522 kit, order soldered headers | £5.99 | Listed in stock | **Only if soldered option chosen** | Not 5V tolerant | [buyhere22](https://buyhere22.co.uk/product/rfid-rc522-rfid-kit-reader-writer-mfrc522-ic-card-keyfob-new-uk-stock-uk-seller) |
| **B6 multipack** | 3× PN532 V3 kit | £15.99 | **In stock** | **Usually no** (bent pins) | Cheap PN532 volume; DIP for I2C/SPI/HSU | [Amazon Dorhea](https://www.amazon.co.uk/Module-Communication-Reader-Raspberry-Smartphone/dp/B0B3JBJ7JF) |

**Reader notes**

- **B1** is the only true firmware drop-in for your existing RFID2 code.
- **B2/B3/B6** (PN532) read the same NTAG/MIFARE stickers/cards but need new libraries and different I2C addresses / SPI pins.
- **B4 USB** is useful for registering worker stickers on a PC before deploying to the desk terminal; treat clone-kit listings carefully and prefer ISO14443 Type A UID read/write for attendance.
- **B5/B6** break the solderless rule unless you explicitly order pre-soldered headers.

### Suggested Option B cart

| Path | Items | Est. |
| --- | --- | ---: |
| **B1 — Best solderless spare** | 1× RFID2 | **£4.50** |
| **B2 — Stronger PN532 on ESP32** | 1× Gravity PN532 | **£27.40** |
| **B3 — Pi 4 backup reader** | 1× Waveshare PN532 HAT | **£19.40** |
| **B4 — PC sticker tooling** | 1× ACR122U USB | **£20.79** |
| **B5 — Cheapest (soldering)** | 1× Makers Hut RC522 kit | **£3.99** (flagged) |

---

## Option C — Desk Terminal Add-Ons (use what you have first)

You already have three display paths — **buy nothing for display** unless you want a tiny OLED as a fourth UI.

### Use on-hand displays

| Path | Hardware you own | Best for | Notes |
| --- | --- | --- | --- |
| **C1 — Glanceable RGB** | MatrixPortal S3 + Waveshare P2.5 64×64 | Names / “CLOCKED IN” in colour | Solderless HUB75 ribbon + panel 5V from MatrixPortal. Put RFID2 on MatrixPortal I2C via Grove2Dupont / STEMMA QT adapter. |
| **C2 — Low-power strip** | 8×32 MAX7219-style matrix + included F–F lead | Scrolling READY / name / DENIED | SPI on ELEGOO ESP32 or Pico; keep logic levels 3.3V-safe (many modules are 5V VCC with 3.3V-tolerant DIN — verify). |
| **C3 — Button UI mock** | Pico H breadboard + green/red buttons + indicator | Manual clock-in/out alongside RFID | Already solderless; add RFID2 when Grove2Dupont arrives. |
| **C4 — Presence wake** | PIR module | Wake matrix only when someone approaches | Confirm module VCC/logic (many HC-SR501-style boards are 5V). Level-shift or use 3.3V-safe PIR before ESP32 GPIO. |

### Optional purchases (only if needed)

| Item | Retailer | Price | Stock | Link | Notes |
| --- | --- | ---: | --- | --- | --- |
| Grove2Dupont (same as A) | The Pi Hut | £4.10 | **In stock** | [Product](https://thepihut.com/products/m5stack-grove2dupont-conversion-cable-20cm-10-cables-5-pairs) | Still the key missing adapter for RFID2 ↔ headers / STEMMA breakout. |
| 0.96" OLED 128×64 (SSD1306) | The Pi Hut | £4.00 | **In stock** | [Product](https://thepihut.com/products/0-96-oled-display-module-128x64) | **Optional only** — pre-soldered. Skip if MatrixPortal or 8×32 is enough. |
| Waveshare PN532 HAT | The Pi Hut | £19.40 | **Only 5 left** | [Product](https://thepihut.com/products/nfc-hat-for-raspberry-pi-pn532) | Optional Pi 4 parallel reader; not required for desk UI. |

### Suggested Option C cart

| Path | Buy? | Est. |
| --- | --- | ---: |
| **C1 / C2 / C3 with on-hand gear** | Grove2Dupont only (if not in A) | **£0–£4.10** |
| Optional OLED | Only if you want a fourth UI | +£4.00 |
| Optional Pi PN532 HAT | Dual-reader experiments | +£19.40 |

---

## Overall budget (new spend only)

Prices below are item totals from live pages; **exclude UK shipping** (Pi Hut / ZipNFC / PAC / Amazon add delivery). You already own MCUs, displays, PIR, and Dupont wire.

### Budget tiers

| Tier | What’s in the basket | Est. hardware | When to choose |
| --- | --- | ---: | --- |
| **Lean (~£7–12)** | Grove2Dupont £4.10 + 10× ZipNFC clear NTAG213 stickers £2.40 (+ optional 2× fobs ~£1) | **~£6.50–£12** | Minimum to multi-worker-test with stickers on existing RFID2 + MatrixPortal/8×32 |
| **Recommended (~£20–30)** | Lean + spare RFID2 £4.50 + PAC 10× NTAG215 stickers **or** 10× keyfobs £7.99–£9.99 + 2× cards ~£4 | **~£20–£30** | Hot-swap reader + mix of stickers/fobs/cards for 8–12 “workers” |
| **Expanded solderless (~£45–60)** | Recommended + Waveshare PN532 HAT £19.40 **or** ACR122U USB £20.79 | **~£45–£55** | Second reader path (Pi or PC) for validation / sticker encoding |
| **Premium dual-MCU (~£55–75)** | Recommended + Gravity PN532 £27.40 (instead of/in addition to HAT) | **~£55–£75** | Stronger ESP32 PN532 antenna + keep RFID2 as primary |
| **Avoid unless soldering OK** | RC522 £3.99 or 3× PN532 Amazon £15.99 | +£4–£16 | Only if you accept header soldering |

### Example baskets (copy-ready)

**Lean — sticker-first**

| Qty | Item | £ |
| ---: | --- | ---: |
| 1 | Grove2Dupont 20 cm (5 pairs) | 4.10 |
| 10 | ZipNFC 25 mm clear NTAG213 stickers | 2.40 |
| | **Subtotal** | **6.50** |

**Recommended — spare reader + mixed credentials**

| Qty | Item | £ |
| ---: | --- | ---: |
| 1 | Grove2Dupont | 4.10 |
| 1 | M5Stack RFID2 spare | 4.50 |
| 10 | ZipNFC clear NTAG213 stickers | 2.40 |
| 5 | ZipNFC NTAG213 pear fobs | 2.70 |
| 2 | KSEC NTAG215 cards | 3.98 |
| | **Subtotal** | **17.68** |
| alt | Swap stickers/fobs for PAC 10× NTAG215 stickers (£7.99) or 10× fobs (£9.99) | ~£20–£25 |

**Expanded — add PC or Pi reader**

| Add-on | £ | Role |
| --- | ---: | --- |
| Waveshare PN532 HAT (Pi 4) | 19.40 | Second embedded reader |
| ACR122U USB | 20.79 | Encode/verify stickers on a PC |
| Gravity PN532 | 27.40 | Solderless ESP32 PN532 with longer coil |

### What you do **not** need to buy for budget

| Already owned | Saves |
| --- | --- |
| MatrixPortal S3 + 64×64 RGB | Skips £20–£80 display spend |
| 8×32 LED matrix | Skips OLED / small display |
| Pico H + buttons + jumpers | Skips breadboard UI kit |
| Existing RFID2 + ESP32 + NTAG203 | Core reader already paid for |

---

## Out of stock / skip (checked Dec 5, 2026)

Do not rely on these for this order cycle:

| Item | Retailer | Status |
| --- | --- | --- |
| NTAG213 sewable button | The Pi Hut | Sold out |
| NTAG203 sticker | The Pi Hut | Sold out — use ZipNFC/PAC stickers instead |
| M5Stack 13.56 MHz RFID Cards (5-pack) | The Pi Hut | Out of stock |
| Adafruit PN532 breakout v1.6 | The Pi Hut / Pimoroni | Sold out / out of stock |
| Grove NFC (PN532) | The Pi Hut | Out of stock |
| Pimoroni Arduino-compatible RC522 module | Pimoroni | Out of stock |
| Soldered Electronics Qwiic 0.96" OLED | The Pi Hut | Out of stock |

---

## Recommended purchase path

1. **Lean first** — Grove2Dupont + 10× NTAG213 stickers (~£6.50) to prove multi-worker clock-in on existing RFID2 + your displays.
2. **Recommended** — add spare RFID2 + a few fobs/cards (~£18–£25 total) if the lean path works.
3. **Expanded** — add ACR122U (PC sticker tooling) or Pi PN532 HAT only if you need a second reader path.
4. Skip OLED and soldered RC522/PN532 kits unless those constraints change.

### Quick compatibility matrix

| Part | 3.3V MCU safe | Solderless | Drop-in RFID2 firmware | Form |
| --- | :---: | :---: | :---: | --- |
| Existing RFID2 | Yes | Yes (HY2.0) | Yes (`0x28`) | Unit |
| Spare RFID2 | Yes | Yes | Yes | Unit |
| MatrixPortal S3 + 64×64 | Yes (logic); panel VCC is 5V | Yes (HUB75 ribbon) | Via I2C adapter | Display host |
| 8×32 LED matrix | Verify module VCC | Yes (F–F lead) | N/A (SPI UI) | Display |
| Pico H + buttons | Yes | Yes (breadboard) | Via Grove2Dupont | UI mock |
| PIR | Check 5V vs 3.3V | Bagged module | N/A | Sensor |
| Gravity PN532 | Yes (0–3.3V logic) | Yes (Gravity cable) | No (`0x48`) | Module |
| Waveshare PN532 HAT | Better on Pi 4 | HAT on Pi | No | HAT |
| RC522 kits | Yes (3.3V only) | Usually **no** | No (SPI) | PCB |
| ACR122U USB | N/A (PC USB) | Yes (USB) | No (PC tool) | Desktop |
| NTAG203/213/215 fobs/cards | N/A (passive) | N/A | Yes (UID read) | Card/fob |
| NTAG213/215 stickers | N/A (passive) | N/A | Yes (UID read) | Adhesive |
| Anti-metal NTAG stickers | N/A | N/A | Yes on metal surfaces | Adhesive |
| Optional SSD1306 OLED | Yes | Yes | N/A (`0x3C`) | Display |

---

## Shipping notes

- **The Pi Hut** — UK maker retailer; standard UK shipping; good for combining RFID2, cables, OLED, Gravity PN532, Waveshare HAT in one basket.
- **ZipNFC / PAC Supplies / KSEC** — specialist NFC tag sellers; useful for cheap multi-worker NTAG213/215 packs when Pi Hut NTAG203 stock is low.
- **Makers Hut** — Cardiff, free UK delivery (Royal Mail 48 tracked) on the RC522 kit page; soldering required for headers.
- **Amazon UK** — faster fulfilment on PN532 multipacks; verify seller and expect header soldering unless stated pre-soldered.
