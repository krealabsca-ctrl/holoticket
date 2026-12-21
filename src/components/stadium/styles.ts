// Estilos propios de la experiencia 3D. Van en el componente (no en globals.css)
// para que se apliquen aunque el dev server tenga el CSS global en caché.
export const EXPERIENCE_CSS = `
/* Tarjetas con borde azul luminoso, como el diseño */
.ht-panel {
  position: relative;
  border-radius: 1.5rem;
  background: linear-gradient(180deg, rgba(17, 26, 56, 0.85), rgba(11, 16, 32, 0.9));
  box-shadow: inset 0 0 0 1px rgba(96, 165, 250, 0.22), 0 20px 60px rgba(0, 0, 0, 0.45);
}

/* Etiquetas de zona sobre el estadio 3D */
.ht-zone-pill {
  display: flex; align-items: center; gap: 0.4rem;
  padding: 0.3rem 0.65rem 0.3rem 0.35rem;
  border-radius: 999px;
  font: 600 12px/1 Inter, system-ui, sans-serif; color: #fff; white-space: nowrap;
  background: rgba(11, 16, 32, 0.82);
  box-shadow: inset 0 0 0 1.5px var(--c), 0 6px 18px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(6px);
  cursor: pointer; transition: opacity 0.2s, background 0.15s, box-shadow 0.15s; will-change: transform;
}
.ht-zone-pill b {
  display: grid; place-items: center; min-width: 26px; height: 20px; padding: 0 5px;
  border-radius: 999px; background: var(--c); color: #0B1020; font-weight: 800;
}
.ht-zone-pill span { color: #fbbf24; font-weight: 800; }
.ht-zone-pill:hover, .ht-zone-pill.is-on { background: rgba(11, 16, 32, 0.96); box-shadow: inset 0 0 0 2px #fbbf24, 0 0 24px rgba(251, 191, 36, 0.45); }
.ht-zone-pill.is-hidden { opacity: 0; pointer-events: none !important; }

/* Panel de vidrio flotante sobre la escena */
.ht-glass {
  border-radius: 1.5rem;
  background: linear-gradient(180deg, rgba(15, 23, 52, 0.78), rgba(8, 12, 26, 0.86));
  box-shadow: inset 0 0 0 1px rgba(251, 191, 36, 0.18), 0 30px 80px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(18px) saturate(1.2);
  -webkit-backdrop-filter: blur(18px) saturate(1.2);
}
`;
