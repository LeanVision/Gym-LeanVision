// Extensión de tríceps por encima de la cabeza (1.39), con una mancuerna en
// las dos manos, parado o sentado, vista de costado: separa las repeticiones
// y revisa la técnica de cada una.
//
// Es como el curl al revés: los brazos arriba, los codos quietos apuntando
// al techo, y el antebrazo baja detrás de la cabeza y vuelve a subir.
//
// Lo que NO se revisa: los codos que se abren hacia los costados (eso se ve
// de frente). Se explica en el tutorial.
//
// Los umbrales son un punto de partida; conviene que los revise un
// profesional y ajustarlos con videos reales.

import { percentil, separarRepeticiones } from "./repeticiones.js";

export const UMBRALES = {
  // Repetición: el codo se flexiona al menos esto desde los brazos estirados (ver repeticiones.js).
  inicioRep: 45,
  duracionMinimaRep: 0.6, // s
  // Abajo: el codo doblado al menos esto (la pesa detrás de la cabeza).
  codoMinimo: 100,
  // Arriba: los brazos estirados.
  codoArribaMaximo: 25,
  // El brazo (hombro-codo) respecto de la vertical hacia arriba (p90 de la repetición).
  brazoMaximo: 25,
  // El tronco hacia atrás: más es arquear la espalda para empujar (p10, negativo = atrás).
  arqueoMaximo: 12,
  // Bajada (de los brazos estirados a la pesa abajo) más rápida que esto = dejarla caer.
  bajadaMinima: 0.8, // s
  // Las manos por encima de los hombros (en largos de tronco) en algún momento.
  manosArriba: 0.5,
};

export const PROBLEMAS = {
  recorrido: {
    titulo: "No bajás del todo",
    partes: ["antebrazo"],
    consejo: "Bajá la pesa detrás de la cabeza hasta que los codos queden en ángulo recto o un poco más.",
    peso: 25,
  },
  codoSeMueve: {
    titulo: "El codo se mueve",
    partes: ["brazo"],
    consejo: "Dejá los codos apuntando al techo, cerca de la cabeza: que se muevan solo los antebrazos. Si el codo baja o se va adelante, trabaja el hombro.",
    peso: 20,
  },
  arqueo: {
    titulo: "Arqueás la espalda",
    partes: ["tronco"],
    consejo: "Apretá el abdomen y los glúteos para que el tronco no se vaya hacia atrás. Si tenés que arquearte, el peso es mucho; sentado con respaldo es más fácil.",
    peso: 20,
  },
  sinExtender: {
    titulo: "No estirás los brazos arriba",
    partes: ["antebrazo"],
    momento: "fin",
    consejo: "Subí hasta estirar los brazos por completo, sin trabar de golpe los codos.",
    peso: 15,
  },
  bajada: {
    titulo: "Bajás de golpe",
    partes: ["antebrazo"],
    consejo: "Bajá la pesa despacio, en uno o dos segundos: es la parte que más trabaja y la que cuida el codo.",
    peso: 15,
  },
};

const valores = (cuadros, campo) => cuadros.map((c) => c.a?.[campo]).filter((v) => v != null);

/** Cuánto se separa el brazo de la vertical hacia arriba: 0 = el codo apunta al techo. */
const desvioBrazo = (a) => (a?.brazo != null ? 180 - Math.abs(a.brazo) : null);

/** Revisa una repetición. */
export function revisarRepeticion(cuadros, rep, u = UMBRALES) {
  const tramo = cuadros.slice(rep.inicio, rep.fin + 1);
  const brazos = tramo.map((c) => desvioBrazo(c.a)).filter((v) => v != null);
  const troncos = valores(tramo, "tronco");
  const medidas = {
    codo: cuadros[rep.fondo].a.codo,
    codoArriba: cuadros[rep.fin].a.codo,
    brazo: brazos.length ? percentil(brazos, 90) : null,
    arqueo: troncos.length ? percentil(troncos, 10) : null,
    bajada: cuadros[rep.fondo].t - cuadros[rep.inicio].t,
  };
  const problemas = [];
  if (medidas.codo < u.codoMinimo) {
    problemas.push({ tipo: "recorrido", detalle: `Abajo los codos llegaron a ${medidas.codo.toFixed(0)}° (conviene más de ${u.codoMinimo}°).` });
  }
  if (medidas.brazo != null && medidas.brazo > u.brazoMaximo) {
    problemas.push({ tipo: "codoSeMueve", detalle: `El brazo se separó ${medidas.brazo.toFixed(0)}° de la vertical.` });
  }
  if (medidas.arqueo != null && medidas.arqueo < -u.arqueoMaximo) {
    problemas.push({ tipo: "arqueo", detalle: `El tronco se fue ${(-medidas.arqueo).toFixed(0)}° hacia atrás.` });
  }
  if (medidas.codoArriba > u.codoArribaMaximo) {
    problemas.push({ tipo: "sinExtender", detalle: `Arriba los codos quedaron doblados ${medidas.codoArriba.toFixed(0)}°.` });
  }
  if (medidas.bajada < u.bajadaMinima) {
    problemas.push({ tipo: "bajada", detalle: `Bajaste en ${medidas.bajada.toFixed(1).replace(".", ",")} s (conviene más de 1 s).` });
  }
  return { problemas, medidas };
}

export function puntaje(problemas) {
  return Math.max(0, 100 - problemas.reduce((s, p) => s + PROBLEMAS[p.tipo].peso, 0));
}

export function analizarTriceps(cuadros, u = UMBRALES) {
  const reps = separarRepeticiones(cuadros, "codo", u);
  const repeticiones = reps.map((rep, i) => {
    const r = revisarRepeticion(cuadros, rep, u);
    return {
      numero: i + 1,
      tInicio: cuadros[rep.inicio].t,
      tFondo: cuadros[rep.fondo].t,
      tFin: cuadros[rep.fin].t,
      ...r,
      puntaje: puntaje(r.problemas),
    };
  });
  const avisos = [];
  const alturas = valores(cuadros, "alturaManos");
  if (cuadros.some((c) => c.a) && !valores(cuadros, "codo").length) {
    avisos.push("No vimos bien tu brazo (hombro, codo y muñeca): revisá que el brazo del lado de la cámara se vea durante toda la serie.");
  } else if (alturas.length && Math.max(...alturas) < u.manosArriba) {
    avisos.push("No vimos las manos por encima de la cabeza: en este ejercicio los brazos arrancan estirados hacia el techo.");
  }
  const conteo = {};
  for (const r of repeticiones) for (const p of r.problemas) conteo[p.tipo] = (conteo[p.tipo] || 0) + 1;
  const principales = Object.entries(conteo).sort((a, b) => b[1] - a[1]).map(([tipo, veces]) => ({ tipo, veces }));
  const total = repeticiones.length
    ? Math.round(repeticiones.reduce((s, r) => s + r.puntaje, 0) / repeticiones.length) : null;
  return { repeticiones, principales, puntaje: total, avisos };
}
