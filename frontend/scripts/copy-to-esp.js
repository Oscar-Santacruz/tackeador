// Copia el build de Vite a firmware/data/www para subirlo al ESP32 via LittleFS
import { cpSync, rmSync, existsSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = resolve(__dirname, "../dist");
const dest = resolve(__dirname, "../../firmware/data/www");

if (!existsSync(src)) {
  console.error("❌ No existe dist/. Corré 'npm run build' primero.");
  process.exit(1);
}

// Limpiar destino y copiar
if (existsSync(dest)) rmSync(dest, { recursive: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });

console.log(`✅ Frontend copiado a firmware/data/www`);
console.log(`   Ahora flasheá el filesystem: pio run -t uploadfs`);
