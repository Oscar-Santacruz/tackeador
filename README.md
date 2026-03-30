# RoadBook — Tackeador CVAP Touring

Sistema de tackeador para rally/touring basado en ESP32 con sensor inductivo. El ESP32 levanta una red WiFi propia y sirve la aplicación web directamente desde su memoria flash.

---

## Hardware requerido

- ESP32 DevKit (con chip CP2102 USB-to-UART)
- Sensor inductivo LJ12A3-4-Z/BX (conexión futura — en la PoC se simula con el botón BOOT)
- Cable USB-A a Micro-USB

### Conexión del sensor inductivo (producción)

| Cable sensor | ESP32 |
|---|---|
| Marrón | VIN (5V) |
| Azul | GND |
| Negro | GPIO 14 |

> **PoC actual:** El sensor se simula con el botón **BOOT (GPIO 0)** de la placa. Cada vez que presionás el botón, se registra un pulso.

---

## Estructura del proyecto

```
roadbook-app/
├── firmware/          # PlatformIO — código del ESP32
│   ├── platformio.ini
│   ├── include/
│   │   └── config.h   # Configuración: pines, WiFi, WebSocket
│   ├── src/
│   │   └── main.cpp   # Firmware principal
│   └── data/
│       └── www/       # Frontend buildado (se genera con npm run deploy)
└── frontend/          # Vite + React — aplicación web
    ├── src/
    │   ├── App.jsx
    │   ├── hooks/
    │   │   ├── useRoadbook.js   # WebSocket con el ESP32
    │   │   └── useSession.js    # Sesiones, takeos, cronómetro, CSV
    │   ├── components/
    │   │   ├── ImagePicker.jsx  # Selector de ícono o foto de cámara
    │   │   └── TakeoItem.jsx    # Ítem de la lista de referencias
    │   └── icons/
    │       └── navIcons.jsx     # Íconos SVG de navegación
    └── scripts/
        └── copy-to-esp.js       # Copia el build a firmware/data/www
```

---

## Instalación y deploy

### Requisitos previos

- [VS Code](https://code.visualstudio.com/) con extensión **PlatformIO IDE**
- [Node.js](https://nodejs.org/) (v18 o superior)
- Driver **CP210x USB to UART** de Silicon Labs (para reconocer el ESP32 en Windows)

### 1. Instalar dependencias del frontend

```bash
cd frontend
npm install
```

### 2. Buildear el frontend y copiarlo al firmware

```bash
cd frontend
npm run deploy
```

Esto genera el build de producción en `dist/` y lo copia automáticamente a `firmware/data/www/`.

### 3. Flashear el firmware al ESP32

1. Conectá el ESP32 por USB
2. Abrí la carpeta `firmware/` en VS Code
3. En el panel **PlatformIO Project Tasks** → **General** → **Upload**

> ⚠️ **Si aparece "Wrong boot mode detected":** Mantené presionado el botón **BOOT**, luego presioná y soltá **EN** (reset), y después soltá **BOOT**. Así el ESP32 entra en modo de descarga.

### 4. Flashear el sistema de archivos (frontend)

En el panel **PlatformIO Project Tasks** → **Platform** → **Upload Filesystem Image**

> Esto sube la carpeta `firmware/data/` a la memoria flash del ESP32 (LittleFS).

---

## Uso

### Conectarse al ESP32

1. Desde el celular o tablet, conectate a la red WiFi:
   - **SSID:** `RoadBook-AP`
   - **Contraseña:** `roadbook1`
2. Abrí el browser (Chrome o Safari) y entrá a: `http://192.168.4.1`

### Flujo de uso

1. **Iniciar sesión** — tocá el botón verde para arrancar el cronómetro
2. **Simular pulsos** — presioná el botón **BOOT** en la placa ESP32 (en producción, el sensor lo hace automáticamente)
3. **Taquear una referencia:**
   - Seleccioná un ícono de navegación o tomá una foto con la cámara
   - Escribí una descripción (ej: "Curva cerrada a la derecha")
   - Ajustá la velocidad de referencia
   - Tocá **TAQUEAR**
4. **Exportar** — tocá "Exportar CSV" para descargar el recorrido completo

### Calcular el factor de distancia

El factor determina cuántos mm recorre el vehículo por cada pulso del sensor.

**Fórmula:** `factor = (π × diámetro de rueda en mm) / pulsos por vuelta`

Se puede calibrar midiendo distancia real vs pulsos contados en un tramo conocido y ajustando el factor desde la interfaz.

---

## Configuración

Editá `firmware/include/config.h` para cambiar:

| Parámetro | Default | Descripción |
|---|---|---|
| `SENSOR_PIN` | `0` (BOOT) | GPIO del sensor |
| `DEBOUNCE_MS` | `200` | Tiempo mínimo entre pulsos (ms) |
| `DISTANCE_PER_PULSE_MM` | `333.3` | Factor inicial (mm/pulso) |
| `FLUSH_INTERVAL_MS` | `5000` | Cada cuánto guarda en flash |
| `WIFI_AP_SSID` | `RoadBook-AP` | Nombre de la red WiFi |
| `WIFI_AP_PASS` | `roadbook1` | Contraseña WiFi |

---

## Persistencia de datos

- **ESP32 (LittleFS):** guarda pulsos acumulados y configuración. Sobrevive reinicios.
- **Celular (IndexedDB via Dexie.js):** guarda todas las sesiones y takeos localmente en el browser. No requiere conexión a internet.
