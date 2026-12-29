// Peso muerto rumano: bisagra de cadera con las rodillas apenas dobladas,
// de pie hasta media tibia y de vuelta, visto de costado.
//
// Lo que NO se revisa: la espalda redondeada, igual que en el peso muerto
// (MediaPipe no tiene puntos en la columna). Se explica en el tutorial.
//
// Los umbrales son un punto de partida; conviene que los revise un
// profesional y ajustarlos con videos reales.

import { percentil, separarRepeticiones } from "./repeticiones.js";

export const UMBRALES = {
  // Repetición: la cadera se flexiona al menos esto desde de pie.
  inicioRep: 35,
  duracionMinimaRep: 0.8, // s
  // Abajo: menos flexión de cadera que esto es bajar poco (NASM: hasta
  // sentir la parte de atrás del muslo, más o menos a media tibia).
  caderaMinima: 60,
  // Rodillas "apenas dobladas": más que esto ya es una sentadilla.
  rodillaMaxima: 40,
  // Barra lejos: manos más adelante de la mitad del pie que esto (en largos
  // de tronco), mediana de la repetición. Igual que en el peso muerto.
  barraMaxima: 0.25,
  // Arriba: sin tirarse hacia atrás.
  troncoAtrasMaximo: -15,
};

export const PROBLEMAS = {
  rodillas: {
    titulo: "Rodillas muy dobladas",
    partes: ["muslo", "tibia"],
    consejo: "Las rodillas quedan apenas dobladas todo el tiempo: el movimiento es llevar la cadera hacia atrás, no agacharse.",
    peso: 25,
  },
  poco: {
    titulo: "Bajás poco",
    partes: ["tronco", "muslo"],
    consejo: "Llevá la cadera bien hacia atrás hasta sentir que se estira la parte de atrás del muslo, más o menos con la barra a media tibia.",
    peso: 20,
  },
  barraLejos: {
    titulo: "La barra se aleja del cuerpo",
    partes: ["brazo", "antebrazo"],
    consejo: "Bajá la barra pegada a las piernas, casi rozándolas, con los hombros hacia atrás.",
    peso: 25,
  },
  haciaAtras: {
    titulo: "Te tirás hacia atrás arriba",
    partes: ["tronco"],
    momento: "fin",
    consejo: "Arriba, empujá la cadera hacia adelante y quedate derecho, sin arquear la espalda hacia atrás.",
    peso: 10,
  },
};

export function puntaje(problemas) {
  return Math.max(0, 100 - problemas.reduce((s, p) => s + PROBLEMAS[p.tipo].peso, 0));
}

export function analizarRumano(cuadros, u = UMBRALES) {
  const reps = separarRepeticiones(cuadros, "cadera", u);
  const repeticiones = reps.map((rep, i) => {
    const hasta = i + 1 < reps.length ? reps[i + 1].inicio : cuadros.length - 1;
    const abajo = cuadros[rep.fondo].a;
    const tramo = cuadros.slice(rep.inicio, rep.fin + 1).filter((c) => c.a);
    const barras = tramo.map((c) => c.a.barra).filter((v) => v != null);
    const arriba = cuadros.slice(rep.fondo, hasta + 1).filter((c) => c.a)
      .reduce((m, c) => (!m || c.a.tronco < m.a.tronco ? c : m), null);
    const medidas = {
      cadera: abajo.cadera,
      rodilla: abajo.rodilla,
      barra: barras.length ? percentil(barras, 50) : null,
      troncoArriba: arriba?.a.tronco ?? null,
    };
    const problemas = [];
    if (medidas.rodilla > u.rodillaMaxima) {
      problemas.push({ tipo: "rodillas", detalle: `Abajo, las rodillas se doblaron ${medidas.rodilla.toFixed(0)}° (conviene menos de ${u.rodillaMaxima}°).` });
    }
    if (medidas.cadera < u.caderaMinima) {
      problemas.push({ tipo: "poco", detalle: `La cadera se dobló ${medidas.cadera.toFixed(0)}°.` });
    }
    if (medidas.barra != null && medidas.barra > u.barraMaxima) {
      problemas.push({ tipo: "barraLejos", detalle: "Las manos pasaron por delante de la mitad del pie." });
    }
    if (medidas.troncoArriba != null && medidas.troncoArriba < u.troncoAtrasMaximo) {
      problemas.push({ tipo: "haciaAtras", detalle: `Arriba el tronco quedó ${(-medidas.troncoArriba).toFixed(0)}° hacia atrás.` });
    }
    return {
      numero: i + 1,
      tInicio: cuadros[rep.inicio].t,
      tFondo: cuadros[rep.fondo].t,
      tFin: cuadros[rep.fin].t,
      problemas,
      medidas,
      puntaje: puntaje(problemas),
    };
  });
  const avisos = [];
  if (repeticiones.length && repeticiones.every((r) => r.medidas.barra == null)) {
    avisos.push("No vimos tus manos, así que no revisamos el recorrido de la barra.");
  }
  const conteo = {};
  for (const r of repeticiones) for (const p of r.problemas) conteo[p.tipo] = (conteo[p.tipo] || 0) + 1;
  const principales = Object.entries(conteo).sort((a, b) => b[1] - a[1]).map(([tipo, veces]) => ({ tipo, veces }));
  const total = repeticiones.length
    ? Math.round(repeticiones.reduce((s, r) => s + r.puntaje, 0) / repeticiones.length) : null;
  return { repeticiones, principales, puntaje: total, avisos };
}
