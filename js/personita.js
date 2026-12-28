// La personita: un apodo, una pose y un color que aparecen arriba en Hoy y en
// Tu perfil. Las poses son muñequitos del mismo trazo que los de los
// ejercicios. Todo queda guardado solo en el celular (no se comparte).

export const POSES = {
  brazos: { texto: "Festejando", trazos: '<circle cx="24" cy="12" r="5" fill="currentColor"/><path d="M24 19v13M24 32l-7 10M24 32l7 10M24 21l-10-12M24 21l10-12"/>' },
  parada: { texto: "Parada", trazos: '<circle cx="24" cy="10" r="5" fill="currentColor"/><path d="M24 17v14M24 31l-6 11M24 31l6 11M14 22l10-3 10 3"/>' },
  sentadilla: { texto: "Sentadilla", trazos: '<circle cx="22" cy="10" r="5" fill="currentColor"/><path d="M21 17l-3 13M18 30l12 1M30 31l-2 11M20 21h16"/>' },
  yoga: { texto: "Yoga", trazos: '<circle cx="24" cy="9" r="5" fill="currentColor"/><path d="M24 16v16M24 32v10M24 32l-8-4M24 22l-12-4M24 22l12-4"/>' },
  corre: { texto: "Corriendo", trazos: '<circle cx="28" cy="9" r="5" fill="currentColor"/><path d="M26 16l-4 14M22 30l-8 6M22 30l8 4 2 8M25 19l-9 4M25 19l8 6"/>' },
  silla: { texto: "En la silla", trazos: '<circle cx="20" cy="10" r="5" fill="currentColor"/><path d="M20 17v12h10v13M20 22h12M12 20v22M12 32h8"/>' },
};

export const COLORES = [
  { valor: "#FF7A59", texto: "Naranja" },
  { valor: "#FFB627", texto: "Amarillo" },
  { valor: "#34C9A0", texto: "Verde" },
  { valor: "#B49CFF", texto: "Violeta" },
  { valor: "#5AA9FF", texto: "Celeste" },
  { valor: "#FF6FA8", texto: "Rosa" },
];

export const NOMBRE_MAXIMO = 20;
const CLAVE = "personita";
const POR_DEFECTO = { nombre: "", pose: "brazos", color: COLORES[0].valor };

export function normalizar(p) {
  return {
    nombre: typeof p?.nombre === "string" ? p.nombre.trim().slice(0, NOMBRE_MAXIMO) : "",
    pose: POSES[p?.pose] ? p.pose : POR_DEFECTO.pose,
    color: COLORES.some((c) => c.valor === p?.color) ? p.color : POR_DEFECTO.color,
  };
}

export function leer() {
  try { return normalizar(JSON.parse(localStorage.getItem(CLAVE) ?? "null")); } catch { return { ...POR_DEFECTO }; }
}

export function guardar(p) {
  const limpia = normalizar(p);
  try { localStorage.setItem(CLAVE, JSON.stringify(limpia)); } catch { /* sin almacenamiento */ }
  return limpia;
}

// El dibujo de la pose (sin el círculo de color: eso lo pone la hoja de estilos).
export const dibujo = (pose) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(POSES[pose] ?? POSES.brazos).trazos}</svg>`;
