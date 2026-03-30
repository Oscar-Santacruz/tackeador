#pragma once

// --- Pin Configuration ---
#define SENSOR_PIN        0     // BOOT button (GPIO 0) - simulates inductive sensor
#define SENSOR_ACTIVE_LOW true  // BOOT button is active LOW

// --- Debounce ---
#define DEBOUNCE_MS       200   // Minimum ms between valid pulses

// --- Distance default (calibrado: pi x diametro_rueda / pulsos_por_vuelta) ---
#define DISTANCE_PER_PULSE_MM  333.3f

// --- Persistence ---
#define FLUSH_INTERVAL_MS 5000  // Save to LittleFS every 5 seconds
#define DATA_FILE         "/data/pulses.json"
#define CONFIG_FILE       "/data/config.json"

// --- WiFi AP ---
#define WIFI_AP_SSID      "RoadBook-AP"
#define WIFI_AP_PASS      "roadbook1"  // min 8 chars, dejá vacío para red abierta
#define WIFI_AP_IP        "192.168.4.1"

// --- WebSocket ---
#define WS_PATH           "/ws"
