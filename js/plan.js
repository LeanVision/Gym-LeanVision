// La semana combinada: cada día mezcla una disciplina de fuerza (Gym o
// Calistenia) con una de movilidad o yoga para terminar, según lo que la
// persona eligió combinar, sus cuidados (lesiones) y el equipo que tiene.
// También la racha y los días entrenados en la semana. Todo queda en el celular.
//
// Las series y repeticiones salen de las mismas recomendaciones del ACSM que
// usa perfil.js (ver docs/criterios-y-fuentes.md, "Perfil y semana sugerida").

import { DIAS_SEMANA, esMayor, completo, sugerirDisciplina } from "./perfil.js";
import { DISCIPLINAS, EJERCICIOS, GRUPOS } from "./ejercicios.js";

export const FUERZA = ["gym", "calistenia"];
export const COMPLEMENTO = ["movilidad", "yoga"];

// Cuidados: qué ejercicios dejamos afuera de la semana (se pueden seguir
// eligiendo a mano desde Explorar).
export const CUIDADOS = [
  { id: "rodilla", texto: "Rodilla", evita: ["estocadas"], aviso: "Por tu rodilla, dejamos afuera las estocadas." },
  { id: "espalda", texto: "Espalda baja", evita: ["pesoMuerto"], aviso: "Por tu espalda, dejamos afuera el peso muerto." },
  { id: "hombro", texto: "Hombro", evita: ["pressMilitar", "dominadas", "fondos"], aviso: "Por tu hombro, dejamos afuera el press militar, las dominadas y los fondos." },
];

// Equipo: sin nada marcado, solo ejercicios con el peso del cuerpo.
export const EQUIPO = [
  { id: "barra", texto: "Barra y discos" },
  { id: "mancuernas", texto: "Mancuernas" },
  { id: "dominadas", texto: "Barra de dominadas" },
];
const PESAS = ["barra", "mancuernas"];
const NECESITA = {
  pesoMuerto: PESAS, pressBanca: PESAS, pressMilitar: PESAS, remo: PESAS, curl: PESAS, hipThrust: PESAS,
  dominadas: ["dominadas"],
};

const lista = (v, validos) => (Array.isArray(v) ? [...new Set(v.filter((x) => validos.includes(x)))] : null);

// Lo que se combina si todavía no eligió nada: la disciplina sugerida y un complemento.
export function combinarPorDefecto(p) {
  const s = sugerirDisciplina(p)?.id;
  if (!s) return [];
  if (FUERZA.includes(s)) return [s, "movilidad"];
  return s === "movilidad" ? ["movilidad", "yoga"] : ["yoga", "movilidad"];
}

// Las preferencias guardadas, completas: si falta algo, lo que corresponde al perfil.
export function preferencias(p, guardadas = {}) {
  const combinar = lista(guardadas?.combinar, Object.keys(DISCIPLINAS));
  const cuidados = lista(guardadas?.cuidados, CUIDADOS.map((c) => c.id));
  const equipo = lista(guardadas?.equipo, EQUIPO.map((e) => e.id));
  return {
    combinar: combinar?.length ? combinar : combinarPorDefecto(p),
    cuidados: cuidados ?? [],
    equipo: equipo ?? (p?.lugar === "gimnasio" ? EQUIPO.map((e) => e.id) : p?.lugar === "consultorio" ? ["mancuernas"] : []),
  };
}

// Si el ejercicio entra en la semana con estos cuidados y este equipo.
export function permitido(clave, prefs) {
  if (CUIDADOS.some((c) => prefs.cuidados.includes(c.id) && c.evita.includes(clave))) return false;
  const necesita = NECESITA[clave];
  return !necesita || necesita.some((x) => prefs.equipo.includes(x));
}

export const nombreDe = (clave) => (GRUPOS[clave] ?? EJERCICIOS[clave])?.nombre ?? clave;

function cuanto(p, disciplina) {
  const mayor = esMayor(p);
  const suave = mayor || p.experiencia === "empiezo";
  if (disciplina === "yoga") return { texto: mayor ? "2 × 45 s" : "2 × 30 s", minutos: 3 };
  if (disciplina === "movilidad") return { texto: "2 × 12", minutos: 4 };
  return suave ? { texto: "2 × 12", minutos: 5 } : { texto: "3 × 10", minutos: 8 };
}

// La semana: un día por cada día de entrenamiento, con la disciplina principal
// (rotando si hay más de una), sus ejercicios (rotando la lista) y uno de
// movilidad o yoga para terminar.
export function armarSemanaMixta(p, prefs) {
  if (!completo(p) || !prefs?.combinar?.length) return null;
  const principales = prefs.combinar.filter((d) => FUERZA.includes(d));
  const complementos = prefs.combinar.filter((d) => COMPLEMENTO.includes(d));
  const bases = principales.length ? principales : complementos;
  const cuantos = p.experiencia === "empiezo" || esMayor(p) ? 2 : 3;
  const ejercicios = {};
  for (const d of prefs.combinar) ejercicios[d] = DISCIPLINAS[d].ejercicios.filter((c) => permitido(c, prefs));
  const cursor = {};
  const tomar = (d, n) => {
    const todos = ejercicios[d];
    const elegidos = [];
    for (let k = 0; k < Math.min(n, todos.length); k++) {
      elegidos.push(todos[((cursor[d] ?? 0) + k) % todos.length]);
    }
    cursor[d] = (cursor[d] ?? 0) + elegidos.length;
    return elegidos.map((clave) => ({ clave, disciplina: d, cuanto: cuanto(p, d).texto }));
  };
  let vuelta = 0;
  const dias = DIAS_SEMANA[p.dias].map((dia, i) => {
    const base = bases[i % bases.length];
    const otros = principales.length ? complementos : complementos.filter((d) => d !== base);
    const extra = otros.length ? otros[vuelta++ % otros.length] : null;
    const items = [...tomar(base, cuantos), ...(extra ? tomar(extra, 1) : [])];
    const disciplinas = [...new Set(items.map((x) => x.disciplina))];
    const minutos = 5 + items.reduce((t, x) => t + cuanto(p, x.disciplina).minutos, 0);
    return {
      dia,
      titulo: disciplinas.map((d) => DISCIPLINAS[d].nombre).join(" + "),
      disciplinas,
      ejercicios: items,
      minutos: Math.round(minutos / 5) * 5,
    };
  }).filter((d) => d.ejercicios.length);
  const avisos = CUIDADOS.filter((c) => prefs.cuidados.includes(c.id)).map((c) => c.aviso);
  if (!prefs.equipo.length && prefs.combinar.includes("gym")) {
    avisos.push("Sin equipo marcado, del Gym van solo los ejercicios sin pesas.");
  }
  return { dias, avisos };
}

// Cuántos ejercicios de cada disciplina hay en la semana (para la barra de la mezcla).
export function mezcla(semana) {
  const cuenta = {};
  for (const d of semana?.dias ?? []) for (const x of d.ejercicios) cuenta[x.disciplina] = (cuenta[x.disciplina] ?? 0) + 1;
  return cuenta;
}

// El día de hoy, o el próximo día de entrenamiento (0 es domingo).
export function diaDe(semana, hoy = new Date().getDay()) {
  if (!semana?.dias.length) return null;
  const dia = semana.dias.find((d) => d.dia === hoy);
  if (dia) return { hoy: true, ...dia };
  const orden = (n) => (n - hoy + 7) % 7;
  const proximo = [...semana.dias].sort((a, b) => orden(a.dia) - orden(b.dia))[0];
  return { hoy: false, ...proximo };
}

// ---------------------------------------------------------------------------
// Racha y semana, a partir de las fechas de las sesiones guardadas.

function lunes(fecha) {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// Semanas seguidas con al menos una sesión. La semana actual cuenta si ya
// entrenó; si todavía no, la racha sigue viva desde la semana anterior.
export function semanasSeguidas(fechas, hoy = new Date()) {
  const semanas = new Set(fechas.map((f) => lunes(f).getTime()));
  const d = lunes(hoy);
  if (!semanas.has(d.getTime())) d.setDate(d.getDate() - 7);
  let n = 0;
  while (semanas.has(d.getTime())) {
    n += 1;
    d.setDate(d.getDate() - 7);
  }
  return n;
}

// Los días (0 es domingo) de esta semana, de lunes a domingo, en que entrenó.
export function diasEntrenados(fechas, hoy = new Date()) {
  const esta = lunes(hoy).getTime();
  return new Set(fechas.filter((f) => lunes(f).getTime() === esta).map((f) => new Date(f).getDay()));
}

// Si un ejercicio de la semana (o cualquier variante de su grupo) ya se hizo hoy.
export function hechoHoy(sesiones, clave, hoy = new Date()) {
  const dia = new Date(hoy).toDateString();
  return sesiones.some((s) => new Date(s.fecha).toDateString() === dia
    && (s.ejercicio === clave || EJERCICIOS[s.ejercicio]?.grupo === clave));
}

// ---------------------------------------------------------------------------
// Recordatorio: un evento que se repite cada semana en los días que entrena,
// para agregar al calendario del celular (archivo .ics). No pide permisos ni
// usa notificaciones de la app.

const ICS_DIA = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const dos = (n) => String(n).padStart(2, "0");
const fechaIcs = (d) => `${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}`;

export function recordatorio(semana, { hora = "19:00", url = "", hoy = new Date() } = {}) {
  if (!semana?.dias?.length) return null;
  const [h, m] = (/^\d{1,2}:\d{2}$/.test(hora) ? hora : "19:00").split(":").map(Number);
  const dias = semana.dias.map((d) => d.dia);
  // El primer día que toca desde hoy (hoy incluido si todavía no pasó la hora).
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), h, m);
  for (let i = 0; i < 8 && !(dias.includes(inicio.getDay()) && inicio > hoy); i++) inicio.setDate(inicio.getDate() + 1);
  const fin = new Date(inicio.getTime() + (semana.dias[0].minutos || 30) * 60000);
  const sello = new Date(hoy);
  const utc = `${sello.getUTCFullYear()}${dos(sello.getUTCMonth() + 1)}${dos(sello.getUTCDate())}T${dos(sello.getUTCHours())}${dos(sello.getUTCMinutes())}00Z`;
  const texto = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lean Vision//Movete Bien//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:movete-bien-${utc}@leanvision.ai`,
    `DTSTAMP:${utc}`,
    `DTSTART:${fechaIcs(inicio)}T${dos(h)}${dos(m)}00`,
    `DTEND:${fechaIcs(fin)}T${dos(fin.getHours())}${dos(fin.getMinutes())}00`,
    `RRULE:FREQ=WEEKLY;BYDAY=${dias.map((d) => ICS_DIA[d]).join(",")}`,
    "SUMMARY:Movete Bien: hora de entrenar",
    `DESCRIPTION:${texto(`Abrí Movete Bien y mirá lo que toca hoy.${url ? ` ${url}` : ""}`)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Movete Bien: hora de entrenar",
    "TRIGGER:-PT10M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
