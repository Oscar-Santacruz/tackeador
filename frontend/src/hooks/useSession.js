import { useState, useEffect, useRef, useCallback } from "react";
import { db } from "../db";

export function useSession() {
  const [session, setSession] = useState(null);
  const [takeos, setTakeos] = useState([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const timerRef = useRef(null);

  // --- Cronometro global ---
  useEffect(() => {
    if (!session) return;
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - session.startTime);
    }, 100);
    return () => clearInterval(timerRef.current);
  }, [session]);

  // --- Cargar sesion activa al arrancar ---
  useEffect(() => {
    (async () => {
      const active = await db.sessions.where("active").equals(1).first();
      if (active) {
        setSession(active);
        const list = await db.takeos.where("sessionId").equals(active.id).sortBy("createdAt");
        setTakeos(list);
        setElapsedMs(Date.now() - active.startTime);
      }
    })();
  }, []);

  const startSession = useCallback(async () => {
    // Cierra cualquier sesion activa anterior
    await db.sessions.where("active").equals(1).modify({ active: 0 });
    const id = await db.sessions.add({ startTime: Date.now(), active: 1 });
    const s = await db.sessions.get(id);
    setSession(s);
    setTakeos([]);
    setElapsedMs(0);
  }, []);

  const endSession = useCallback(async () => {
    if (!session) return;
    await db.sessions.update(session.id, { active: 0 });
    setSession(null);
    setTakeos([]);
    setElapsedMs(0);
    clearInterval(timerRef.current);
  }, [session]);

  const addTakeo = useCallback(async ({ description, speed, pulses, distanceMm, image, imageType, presetKey }) => {
    if (!session) return;

    const lastTakeo = takeos[takeos.length - 1];
    const lapTimeMs = lastTakeo
      ? Date.now() - lastTakeo.createdAt
      : Date.now() - session.startTime;

    const takeo = {
      sessionId: session.id,
      description,
      speed: parseFloat(speed) || 0,
      pulses,
      distanceMm,
      globalTimeMs: Date.now() - session.startTime,
      lapTimeMs,
      image: image || null,
      imageType: imageType || null,
      presetKey: presetKey || null,
      createdAt: Date.now(),
    };

    const id = await db.takeos.add(takeo);
    const saved = await db.takeos.get(id);
    setTakeos((prev) => [...prev, saved]);
    return saved;
  }, [session, takeos]);

  const deleteTakeo = useCallback(async (id) => {
    await db.takeos.delete(id);
    setTakeos((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const exportCSV = useCallback(() => {
    if (!takeos.length) return;

    const headers = ["#", "Descripción", "Velocidad (km/h)", "Pulsos", "Distancia (m)", "Distancia Total (km)", "Tiempo Lap", "Tiempo Global"];
    const rows = takeos.map((t, i) => [
      i + 1,
      `"${t.description}"`,
      t.speed,
      t.pulses,
      (t.distanceMm / 1000).toFixed(1),
      (t.distanceMm / 1_000_000).toFixed(3),
      formatTime(t.lapTimeMs),
      formatTime(t.globalTimeMs),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roadbook-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [takeos]);

  return {
    session,
    takeos,
    elapsedMs,
    startSession,
    endSession,
    addTakeo,
    deleteTakeo,
    exportCSV,
  };
}

export function formatTime(ms) {
  if (!ms && ms !== 0) return "--:--:--";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}
