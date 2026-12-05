"""
ESP32 MicroPython — Wi-Fi CICO buttons → FastAPI POST /api/cico

Thonny: Interpreter → MicroPython ESP32, upload config.py + main.py to device.
"""

import json
import time

import network
import urequests
from machine import Pin

import config


def connect_wifi():
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    if not wlan.isconnected():
        wlan.connect(config.WIFI_SSID, config.WIFI_PASSWORD)
        for _ in range(40):
            if wlan.isconnected():
                break
            time.sleep_ms(250)
    return wlan


def post_cico(direction, detail):
    url = config.API_BASE.rstrip("/") + "/api/cico"
    body = {
        "site_id": config.SITE_ID,
        "terminal_id": config.TERMINAL_ID,
        "worker_id": config.WORKER_ID,
        "worker_name": config.WORKER_NAME,
        "nfc_uid": config.NFC_UID,
        "direction": direction,
        "source": "esp32_wifi",
        "detail": detail,
    }
    try:
        res = urequests.post(url, data=json.dumps(body), headers={"Content-Type": "application/json"})
        print("POST", direction, res.status_code, res.text)
        res.close()
        return True
    except Exception as exc:
        print("POST failed:", exc)
        return False


def main():
    wlan = connect_wifi()
    print("wifi:", wlan.ifconfig() if wlan.isconnected() else "down")

    btn_in = Pin(config.PIN_BTN_IN, Pin.IN, Pin.PULL_UP)
    btn_out = Pin(config.PIN_BTN_OUT, Pin.IN, Pin.PULL_UP)
    led = Pin(config.PIN_LED, Pin.OUT)

    last_in = 1
    last_out = 1
    last_fire_in = 0
    last_fire_out = 0

    while True:
        tin = btn_in.value()
        tout = btn_out.value()
        t = time.ticks_ms()

        if last_in == 1 and tin == 0 and time.ticks_diff(t, last_fire_in) > config.DEBOUNCE_MS:
            last_fire_in = t
            led.on()
            post_cico("in", "green button")
            led.off()

        if last_out == 1 and tout == 0 and time.ticks_diff(t, last_fire_out) > config.DEBOUNCE_MS:
            last_fire_out = t
            led.on()
            post_cico("out", "red button")
            time.sleep_ms(80)
            led.off()

        last_in = tin
        last_out = tout
        time.sleep_ms(10)


if __name__ == "__main__":
    main()
