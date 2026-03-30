import { useState } from "react";
import { useRoadbook } from "./hooks/useRoadbook";
import { useSession, formatTime } from "./hooks/useSession";
import { ImagePicker } from "./components/ImagePicker";
import { TakeoItem } from "./components/TakeoItem";
import "./App.css";

export default function App() {
  const { connected, pulses, distanceMm, factor } = useRoadbook();
  const { session, takeos, elapsedMs, startSession, endSession, addTakeo, deleteTakeo, exportCSV } = useSession();

  const [description, setDescription] = useState("");
  const [speed, setSpeed] = useState("45.0");
  const [image, setImage] = useState(null);

  const handleTaquear = async () => {
    if (!session) return;
    await addTakeo({
      description,
      speed,
      pulses,
      distanceMm,
      image: image?.data || null,
      imageType: image?.type || null,
      presetKey: image?.presetKey || null,
    });
    setDescription("");
    setImage(null);
  };

  const distKm = distanceMm / 1_000_000;

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="app-title">
          <WifiIcon />
          <span>CVAP Touring</span>
        </div>
        <div className={`conn-badge ${connected ? "online" : "offline"}`}>
          <span className="conn-dot" />
          {connected ? "Conectado" : "Sin señal"}
        </div>
      </header>

      {/* Dashboard */}
      <section className="dashboard">
        <div className="card">
          <span className="card-label">Velocidad actual</span>
          <div className="card-value">{parseFloat(speed).toFixed(1)} <small>km/h</small></div>
        </div>
        <div className="card">
          <span className="card-label">Pulsos</span>
          <div className="card-value">{pulses} <small>pul</small></div>
        </div>
        <div className="card">
          <span className="card-label">Distancia total</span>
          <div className="card-value">{distKm.toFixed(3)} <small>km</small></div>
        </div>
        <div className="card">
          <span className="card-label">Tiempo de carrera</span>
          <div className="card-value timer">{formatTime(elapsedMs)}</div>
        </div>
      </section>

      {/* Session controls */}
      <div className="session-bar">
        {!session ? (
          <button className="btn btn-start" onClick={startSession}>
            Iniciar sesión
          </button>
        ) : (
          <button className="btn btn-end" onClick={endSession}>
            Finalizar sesión
          </button>
        )}
      </div>

      {/* Taqueador */}
      <section className="taqueador">
        <div className="section-header">
          <div className="section-title">
            <RouteIcon />
            <span>Taqueador — Hoja de Ruta</span>
          </div>
          <button className="btn btn-export" onClick={exportCSV} disabled={!takeos.length}>
            <DownloadIcon />
            Exportar CSV
          </button>
        </div>

        <ImagePicker value={image} onChange={setImage} />

        <div className="form-field">
          <label>Descripción de la referencia</label>
          <input
            type="text"
            placeholder="Ej: Curva cerrada a la derecha..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label>Velocidad (km/h)</label>
          <input
            type="number"
            step="0.5"
            min="0"
            value={speed}
            onChange={(e) => setSpeed(e.target.value)}
          />
        </div>

        <button
          className="btn btn-taquear"
          onClick={handleTaquear}
          disabled={!session || !connected}
        >
          <FlagIcon />
          TAQUEAR
        </button>
      </section>

      {/* Lista de takeos */}
      <section className="takeo-list">
        <div className="section-header">
          <span className="section-label">Registro de referencias</span>
          <span className="section-count">{takeos.length} Referencias totales</span>
        </div>
        {takeos.length === 0 ? (
          <p className="empty-msg">Todavía no hay referencias. ¡Empezá a taquear!</p>
        ) : (
          [...takeos].reverse().map((t, i) => (
            <TakeoItem
              key={t.id}
              takeo={t}
              index={takeos.length - 1 - i}
              onDelete={deleteTakeo}
            />
          ))
        )}
      </section>
    </div>
  );
}

function WifiIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/></svg>;
}
function RouteIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/></svg>;
}
function DownloadIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
}
function FlagIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15" stroke="currentColor" strokeWidth="2"/></svg>;
}
