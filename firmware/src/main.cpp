#include <Arduino.h>
#include <WiFi.h>
#include <ESPAsyncWebServer.h>
#include <AsyncWebSocket.h>
#include <LittleFS.h>
#include <ArduinoJson.h>

#include "config.h"

// --- State ---
volatile uint32_t pulseCount = 0;
volatile unsigned long lastPulseTime = 0;
uint32_t lastSavedPulseCount = 0;
unsigned long lastFlushTime = 0;
float distanceFactorMm = DISTANCE_PER_PULSE_MM;

// --- Server ---
AsyncWebServer server(80);
AsyncWebSocket ws(WS_PATH);

// =============================================================
// Interrupt: pulse counter with debounce
// =============================================================
void IRAM_ATTR onSensorPulse() {
  unsigned long now = millis();
  if (now - lastPulseTime >= DEBOUNCE_MS) {
    pulseCount++;
    lastPulseTime = now;
  }
}

// =============================================================
// Persistence
// =============================================================
void ensureDataDir() {
  if (!LittleFS.exists("/data")) {
    LittleFS.mkdir("/data");
  }
}

void saveData() {
  JsonDocument doc;
  doc["pulses"] = pulseCount;
  File f = LittleFS.open(DATA_FILE, "w");
  if (f) {
    serializeJson(doc, f);
    f.close();
    lastSavedPulseCount = pulseCount;
    Serial.printf("[FS] Saved pulses: %u\n", pulseCount);
  }
}

void loadData() {
  if (!LittleFS.exists(DATA_FILE)) return;
  File f = LittleFS.open(DATA_FILE, "r");
  if (!f) return;
  JsonDocument doc;
  if (!deserializeJson(doc, f)) {
    pulseCount = doc["pulses"] | 0;
  }
  f.close();
}

void saveConfig() {
  JsonDocument doc;
  doc["factor"] = distanceFactorMm;
  File f = LittleFS.open(CONFIG_FILE, "w");
  if (f) {
    serializeJson(doc, f);
    f.close();
    Serial.printf("[FS] Config saved: factor=%.2f\n", distanceFactorMm);
  }
}

void loadConfig() {
  if (!LittleFS.exists(CONFIG_FILE)) return;
  File f = LittleFS.open(CONFIG_FILE, "r");
  if (!f) return;
  JsonDocument doc;
  if (!deserializeJson(doc, f)) {
    distanceFactorMm = doc["factor"] | DISTANCE_PER_PULSE_MM;
  }
  f.close();
  Serial.printf("[FS] Config loaded: factor=%.2f\n", distanceFactorMm);
}

// =============================================================
// WebSocket: build state JSON
// =============================================================
String buildStateJson() {
  JsonDocument doc;
  doc["pulses"] = pulseCount;
  doc["distance_mm"] = (float)pulseCount * distanceFactorMm;
  doc["factor"] = distanceFactorMm;
  String out;
  serializeJson(doc, out);
  return out;
}

void broadcastState() {
  if (ws.count() == 0) return;
  ws.textAll(buildStateJson());
}

// =============================================================
// WebSocket: event handler
// =============================================================
void onWsEvent(AsyncWebSocket* server, AsyncWebSocketClient* client,
               AwsEventType type, void* arg, uint8_t* data, size_t len) {
  if (type == WS_EVT_CONNECT) {
    Serial.printf("[WS] Client #%u connected\n", client->id());
    client->text(buildStateJson());

  } else if (type == WS_EVT_DISCONNECT) {
    Serial.printf("[WS] Client #%u disconnected\n", client->id());

  } else if (type == WS_EVT_DATA) {
    AwsFrameInfo* info = (AwsFrameInfo*)arg;
    if (info->final && info->index == 0 && info->len == len && info->opcode == WS_TEXT) {
      String msg = String((char*)data, len);

      JsonDocument doc;
      if (deserializeJson(doc, msg)) return;

      String cmd = doc["cmd"] | "";

      if (cmd == "reset") {
        saveData(); // guarda antes de resetear
        pulseCount = 0;
        lastPulseTime = 0;
        saveData();
        broadcastState();
        Serial.println("[CMD] Reset pulses");

      } else if (cmd == "set_factor") {
        float newFactor = doc["value"] | 0.0f;
        if (newFactor > 0) {
          distanceFactorMm = newFactor;
          saveConfig();
          broadcastState();
          Serial.printf("[CMD] Factor updated: %.2f mm/pulse\n", distanceFactorMm);
        }
      }
    }
  }
}

// =============================================================
// Setup
// =============================================================
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n=== RoadBook ESP32 ===\n");

  // LittleFS
  if (!LittleFS.begin(true)) {
    Serial.println("[FS] Mount FAILED");
  } else {
    Serial.println("[FS] Mounted OK");
    ensureDataDir();
  }

  // Load persisted state
  loadConfig();
  loadData();
  lastSavedPulseCount = pulseCount;
  Serial.printf("[BOOT] Restored: %u pulses, factor=%.2f\n", pulseCount, distanceFactorMm);

  // Sensor pin
  pinMode(SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(SENSOR_PIN), onSensorPulse, FALLING);

  // WiFi AP
  WiFi.softAP(WIFI_AP_SSID, WIFI_AP_PASS);
  Serial.printf("[WiFi] AP started: %s | IP: %s\n", WIFI_AP_SSID, WiFi.softAPIP().toString().c_str());

  // WebSocket
  ws.onEvent(onWsEvent);
  server.addHandler(&ws);

  // Serve frontend from LittleFS
  server.serveStatic("/", LittleFS, "/www/").setDefaultFile("index.html");

  // 404 fallback → index.html (SPA support)
  server.onNotFound([](AsyncWebServerRequest* req) {
    req->send(LittleFS, "/www/index.html", "text/html");
  });

  server.begin();
  Serial.println("[HTTP] Server started on port 80");
  Serial.println("\n[READY] Connect to WiFi: " WIFI_AP_SSID " | Open: http://" WIFI_AP_IP "\n");

  lastFlushTime = millis();
}

// =============================================================
// Loop
// =============================================================
void loop() {
  unsigned long now = millis();

  // Periodic flush
  if (pulseCount != lastSavedPulseCount && (now - lastFlushTime >= FLUSH_INTERVAL_MS)) {
    saveData();
    lastFlushTime = now;
  }

  // Broadcast WebSocket updates (throttled)
  static unsigned long lastBroadcast = 0;
  static uint32_t lastBroadcastPulses = UINT32_MAX;
  if (pulseCount != lastBroadcastPulses && (now - lastBroadcast >= 300)) {
    broadcastState();
    lastBroadcastPulses = pulseCount;
    lastBroadcast = now;

    float dist = (float)pulseCount * distanceFactorMm;
    Serial.printf("Pulses: %u | Distance: %.1f mm (%.3f km)\n",
                  pulseCount, dist, dist / 1e6f);
  }

  // WebSocket cleanup
  ws.cleanupClients();

  delay(10);
}
