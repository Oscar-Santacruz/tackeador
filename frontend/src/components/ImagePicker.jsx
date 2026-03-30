import { useRef } from "react";
import { NAV_ICONS, NavIcon } from "../icons/navIcons";

export function ImagePicker({ value, onChange }) {
  const fileRef = useRef(null);

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onChange({ type: "photo", data: ev.target.result, presetKey: null });
    };
    reader.readAsDataURL(file);
  };

  const handlePreset = (key) => {
    onChange({ type: "preset", data: null, presetKey: key });
  };

  const handleClear = () => onChange(null);

  return (
    <div className="image-picker">
      <div className="ip-presets">
        {NAV_ICONS.map((icon) => (
          <button
            key={icon.key}
            type="button"
            className={`ip-preset-btn ${value?.presetKey === icon.key ? "active" : ""}`}
            onClick={() => handlePreset(icon.key)}
            title={icon.label}
          >
            <NavIcon iconKey={icon.key} size={22} />
          </button>
        ))}
        <button
          type="button"
          className="ip-preset-btn ip-camera"
          onClick={() => fileRef.current?.click()}
          title="Tomar foto"
        >
          <CameraIcon />
        </button>
      </div>

      {value && (
        <div className="ip-preview">
          {value.type === "photo" ? (
            <img src={value.data} alt="referencia" />
          ) : (
            <div className="ip-preview-icon">
              <NavIcon iconKey={value.presetKey} size={36} />
            </div>
          )}
          <button type="button" className="ip-clear" onClick={handleClear}>✕</button>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: "none" }}
        onChange={handlePhoto}
      />
    </div>
  );
}

function CameraIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
      <circle cx="12" cy="13" r="4"/>
    </svg>
  );
}
