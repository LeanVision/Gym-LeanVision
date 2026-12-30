// Estocadas (zancadas), vistas de costado: separa las repeticiones y revisa
// la técnica de cada una. Sirve tanto para estocadas en el lugar como
// alternando piernas: la repetición se cuenta con la rodilla que quedó adelante.
//
// Lo que NO se revisa: la rodilla de adelante que se va hacia adentro. Eso
// se ve de frente, no de costado. Se explica en el tutorial.
//
// Los umbrales son un punto de partida; conviene que los revise un
// profesional y ajustarlos con videos reales.

import { separarRepeticiones } from "./repeticiones.js";

export const UMBRALES = {
  // Repetición: la rodilla de adelante se flexiona al menos esto (ver repeticiones.js).
  inicioRep: 35,
  duracionMinimaRep: 0.6, // s
  // Profundidad: abajo de todo la rodilla de adelante debería llegar a ~90°.
  rodillaMinima: 75,
  // Tibia de adelante respecto de la vertical: más que esto, el paso es corto
  // y el peso se va a la punta del pie. Que la rodilla pase un poco la punta
  // del pie no es un error en sí (Illmeier y Rechberger, 2023): con un paso
  // del largo de la pierna, el recomendado, el tobillo se dobla unos 3°, y
  // con medio largo de pierna, unos 14° (Song y col., 2023). 30° es un paso
  // claramente corto. Ver docs/criterios-y-fuentes.md.
  tibiaMaxima: 30,
  // Torso respecto de la vertical en el punto más bajo.
  troncoMaximo: 25,
};

export const PROBLEMAS = {
  profundidad: {
    titulo: "Poca profundidad",
    partes: ["muslo", "tibia"],
    consejo: "Bajá la cadera recto hacia abajo hasta que las dos rodillas queden a unos 90°, con la de atrás cerca del piso.",
    peso: 25,
  },
  rodillaAdelante: {
    titulo: "Paso corto",
    partes: ["tibia"],
    consejo: "Dá un paso más largo, de más o menos el largo de tu pierna, y bajá la cadera hacia abajo, no hacia adelante, con el peso en todo el pie de adelante. Que la rodilla pase un poco la punta del pie no es un problema.",
    peso: 25,
  },
  tronco: {
    titulo: "Torso inclinado",
    partes: ["tronco"],
    consejo: "Mantené el pecho arriba y el torso derecho, con el abdomen firme: la estocada baja la cadera, no inclina la espalda.",
    peso: 20,
  },
};

/** Revisa una repetición en su punto más bajo. */
export function revisarRepeticion(cuadros, rep, u = UMBRALES) {
  const fondo = cuadros[rep.fondo].a;
  const medidas = {
    rodillaDelantera: fondo.rodillaDelantera,
    rodillaTrasera: fondo.rodillaTrasera,
    tibiaDelantera: fondo.tibiaDelantera,
    tronco: fondo.tronco,
  };
  const problemas = [];
  if (medidas.rodillaDelantera != null && medidas.rodillaDelantera < u.rodillaMinima) {
    problemas.push({ tipo: "profundidad", detalle: `La rodilla de adelante llegó a ${medidas.rodillaDelantera.toFixed(0)}° (conviene unos 90°).` });
  }
  if (medidas.tibiaDelantera > u.tibiaMaxima) {
    problemas.push({ tipo: "rodillaAdelante", detalle: `La tibia de adelante se inclinó ${medidas.tibiaDelantera.toFixed(0)}° hacia adelante: el peso se fue a la punta del pie.` });
  }
  if (medidas.tronco > u.troncoMaximo) {
    problemas.push({ tipo: "tronco", detalle: `El torso se inclinó ${medidas.tronco.toFixed(0)}° (conviene menos de ${u.troncoMaximo}°).` });
  }
  return { problemas, medidas };
}

export function puntaje(problemas) {
  return Math.max(0, 100 - problemas.reduce((s, p) => s + PROBLEMAS[p.tipo].peso, 0));
}

export function analizarEstocadas(cuadros, u = UMBRALES) {
  const reps = separarRepeticiones(cuadros, "rodillaDelantera", u);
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
  if (!cuadros.some((c) => c.a?.rodillaDelantera != null)) {
    avisos.push("No vimos bien tus dos piernas: revisá que estés de costado y con el cuerpo entero en cuadro.");
  }
  const conteo = {};
  for (const r of repeticiones) for (const p of r.problemas) conteo[p.tipo] = (conteo[p.tipo] || 0) + 1;
  const principales = Object.entries(conteo).sort((a, b) => b[1] - a[1]).map(([tipo, veces]) => ({ tipo, veces }));
  const total = repeticiones.length
    ? Math.round(repeticiones.reduce((s, r) => s + r.puntaje, 0) / repeticiones.length) : null;
  return { repeticiones, principales, puntaje: total, avisos };
}

// Sentadilla búlgara: una estocada con el pie de atrás arriba de un banco.
// Se cuenta y se revisa igual, con la rodilla de adelante; el pie de atrás
// en el banco deja la tibia de adelante y el tronco un poco más inclinados.
export const bulgara = {
  UMBRALES: { ...UMBRALES, tibiaMaxima: 35, troncoMaximo: 30 },
  PROBLEMAS: {
    profundidad: {
      ...PROBLEMAS.profundidad,
      consejo: "Bajá la cadera recto hacia abajo hasta que el muslo de adelante quede más o menos paralelo al piso.",
    },
    rodillaAdelante: {
      ...PROBLEMAS.rodillaAdelante,
      titulo: "Pie de adelante muy cerca del banco",
      consejo: "Alejá un poco el pie de adelante del banco: al bajar, el peso va en todo el pie de adelante, no en la punta.",
    },
    tronco: {
      ...PROBLEMAS.tronco,
      consejo: "Pecho arriba y abdomen firme, con el peso sobre la pierna de adelante. Un poco inclinado está bien; echarte encima carga la espalda baja.",
    },
  },
  analizar: (cuadros) => analizarEstocadas(cuadros, bulgara.UMBRALES),
};

// Estocada hacia atrás (1.39): el pie de atrás va y vuelve, y el de adelante
// queda quieto. Abajo la postura es la misma que en la estocada, así que se
// revisa igual; suele cargar menos la rodilla de adelante.
export const atras = {
  UMBRALES,
  PROBLEMAS: {
    ...PROBLEMAS,
    profundidad: {
      ...PROBLEMAS.profundidad,
      consejo: "Dá un paso largo hacia atrás y bajá la rodilla de atrás hasta casi tocar el piso, con el muslo de adelante cerca de quedar paralelo.",
    },
  },
  analizar: (cuadros) => analizarEstocadas(cuadros, UMBRALES),
};
