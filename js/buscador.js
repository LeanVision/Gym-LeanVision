// Buscador de ejercicios (1.40). Busca por nombre, por lo que se revisa,
// por disciplina y por la zona del cuerpo que trabaja. No distingue
// mayúsculas ni tildes: "biceps" encuentra el curl de bíceps.

import { EJERCICIOS, DISCIPLINAS } from "./ejercicios.js";

/** Minúsculas y sin tildes. */
export const normalizar = (texto) => String(texto ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

// La zona del cuerpo que más trabaja cada ejercicio. Un ejercicio puede
// estar en varias. `otras` son otras formas de decirlo.
export const ZONAS = {
  piernas: {
    nombre: "Piernas", otras: ["pierna", "cuadriceps", "muslos", "rodilla", "rodillas"],
    ejercicios: ["sentadilla", "sentadillaGoblet", "bulgara", "estocadas", "zancadaAtras", "pesoMuerto", "pesoMuertoRumano", "pararseSilla", "talones", "marcha", "extensionRodilla", "flexionRodilla", "sillaYoga", "guerrero"],
  },
  gluteos: {
    nombre: "Glúteos", otras: ["gluteo", "cola", "cadera"],
    ejercicios: ["hipThrust", "puenteGluteos", "puenteYoga", "sentadilla", "bulgara", "estocadas", "zancadaAtras", "pesoMuertoRumano"],
  },
  brazos: {
    nombre: "Brazos", otras: ["brazo", "biceps", "triceps"],
    ejercicios: ["curl", "curlMartillo", "curlSentado", "tricepsCabeza", "fondos", "fondosBanco", "flexiones", "flexionesRodillas", "flexionesInclinadas"],
  },
  pecho: {
    nombre: "Pecho", otras: ["pectorales"],
    ejercicios: ["pressBanca", "flexiones", "flexionesRodillas", "flexionesInclinadas", "fondos"],
  },
  espalda: {
    nombre: "Espalda", otras: ["dorsales", "lumbar", "columna"],
    ejercicios: ["dominadas", "dominadasSupinas", "remoBarra", "remoPolea", "remoMaquina", "pesoMuerto", "pesoMuertoRumano", "cobra", "perroBocaAbajo"],
  },
  hombros: {
    nombre: "Hombros", otras: ["hombro", "deltoides"],
    ejercicios: ["pressMilitar", "brazosArriba", "tricepsCabeza", "perroBocaAbajo", "planchaAlta"],
  },
  abdomen: {
    nombre: "Abdomen", otras: ["abdominales", "abdominal", "panza", "core", "zona media"],
    ejercicios: ["encogimiento", "abdominalCompleto", "elevacionPiernas", "crunchInverso", "plancha", "planchaAlta", "bote"],
  },
  estirar: {
    nombre: "Estirar", otras: ["estiramiento", "estiramientos", "flexibilidad", "elongar", "elongacion"],
    ejercicios: ["perroBocaAbajo", "cobra", "nino", "pinza", "guerrero"],
  },
  equilibrio: {
    nombre: "Equilibrio", otras: ["balance", "estabilidad"],
    ejercicios: ["talones", "marcha", "guerrero", "bote", "bulgara", "sillaYoga"],
  },
};

/** La primera disciplina que lista el ejercicio (o su grupo, como remo). */
export function disciplinaDe(id) {
  const e = EJERCICIOS[id];
  if (!e) return null;
  for (const [clave, d] of Object.entries(DISCIPLINAS)) {
    if (d.ejercicios.includes(id) || (e.grupo && d.ejercicios.includes(e.grupo))) return clave;
  }
  return null;
}

/** Los ejercicios de una zona, en el orden del catálogo. */
export function deZona(zona) {
  const z = ZONAS[zona];
  if (!z) return [];
  return Object.keys(EJERCICIOS).filter((id) => z.ejercicios.includes(id));
}

// Todo lo que se puede buscar de un ejercicio, en tres partes: el nombre
// pesa más, después la zona y la disciplina, y al final lo que se revisa.
function textos(id) {
  const e = EJERCICIOS[id];
  const disciplinas = Object.values(DISCIPLINAS)
    .filter((d) => d.ejercicios.includes(id) || (e.grupo && d.ejercicios.includes(e.grupo)))
    .map((d) => d.nombre);
  const zonas = Object.values(ZONAS).filter((z) => z.ejercicios.includes(id)).flatMap((z) => [z.nombre, ...z.otras]);
  return { nombre: normalizar(e.nombre), zona: normalizar([...disciplinas, ...zonas].join(" ")), resumen: normalizar(e.resumen) };
}

/**
 * Los ejercicios que coinciden con el texto: cada palabra tiene que
 * aparecer en alguna parte. Primero los que la tienen en el nombre, después
 * en la zona o la disciplina; a igual peso, en el orden del catálogo.
 */
export function buscar(texto) {
  const palabras = normalizar(texto).split(/\s+/).filter((p) => p.length >= 2);
  if (!palabras.length) return [];
  const encontrados = [];
  for (const id of Object.keys(EJERCICIOS)) {
    const t = textos(id);
    const pesos = palabras.map((p) => (t.nombre.includes(p) ? 3 : t.zona.includes(p) ? 2 : t.resumen.includes(p) ? 1 : 0));
    if (pesos.includes(0)) continue;
    encontrados.push({ id, peso: pesos.reduce((a, b) => a + b, 0) });
  }
  return encontrados.sort((a, b) => b.peso - a.peso).map((x) => x.id);
}
