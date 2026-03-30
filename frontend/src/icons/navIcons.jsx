export const NAV_ICONS = [
  { key: "straight",     label: "Recto" },
  { key: "curve-right",  label: "Curva derecha" },
  { key: "curve-left",   label: "Curva izquierda" },
  { key: "turn-right",   label: "Giro derecha" },
  { key: "turn-left",    label: "Giro izquierda" },
  { key: "uturn",        label: "Media vuelta" },
  { key: "cross",        label: "Cruce" },
  { key: "t-right",      label: "T derecha" },
  { key: "t-left",       label: "T izquierda" },
];

const S = { width: 32, height: 32, viewBox: "0 0 32 32", fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" };

export function NavIcon({ iconKey, size = 32, color = "currentColor" }) {
  const props = { ...S, width: size, height: size, stroke: color };

  switch (iconKey) {
    case "straight":
      return <svg {...props}><path d="M16 28V8"/><path d="M10 14l6-6 6 6"/></svg>;

    case "curve-right":
      return <svg {...props}><path d="M10 28 Q10 14 22 8"/><path d="M16 8l6 0 0 6"/></svg>;

    case "curve-left":
      return <svg {...props}><path d="M22 28 Q22 14 10 8"/><path d="M16 8l-6 0 0 6"/></svg>;

    case "turn-right":
      return <svg {...props}><path d="M8 28V16h12"/><path d="M14 10l6 6-6 6"/></svg>;

    case "turn-left":
      return <svg {...props}><path d="M24 28V16H12"/><path d="M18 10l-6 6 6 6"/></svg>;

    case "uturn":
      return <svg {...props}><path d="M10 28V14a6 6 0 0 1 12 0v4"/><path d="M16 12l6 6-6 6"/></svg>;

    case "cross":
      return <svg {...props}><path d="M16 4v24M4 16h24"/><path d="M12 8l4-4 4 4"/></svg>;

    case "t-right":
      return <svg {...props}><path d="M16 4v16M16 20h10"/><path d="M20 14l6 6-6 6"/><path d="M4 20h12"/></svg>;

    case "t-left":
      return <svg {...props}><path d="M16 4v16M16 20H6"/><path d="M12 14l-6 6 6 6"/><path d="M16 20h12"/></svg>;

    default:
      return <svg {...props}><circle cx="16" cy="16" r="6"/></svg>;
  }
}
