// Fondos en paralelas (dips), vistos de costado: separa las repeticiones y
// revisa la técnica de cada una.
//
// Lo que NO se revisa: si los codos se abren hacia los costados ni si los
// hombros se van hacia las orejas (de costado no se distingue bien). Se
// explica en el tutorial.
//
// Los umbrales son un punto de partida; conviene que los revise un
// profesional y ajustarlos con videos reales. Ver docs/criterios-y-fuentes.md.

import { separarRepeticiones } from "./repeticiones.js";

export const UMBRALES = {
  // Repetición: el codo se flexiona al menos esto por encima de los brazos estirados.
  inicioRep: 35,
  duracionMinimaRep: 0.6, // s
  // Abajo: el hombro tiene que pasar por debajo del codo (StrongLifts). Más
  // de esto por debajo (en largos de tronco) es bajar de más.
  hombroMinimo: 0,
  hombroMaximo: 0.3,
  // Arriba: los brazos estirados.
  codoArribaMaximo: 25,
  // Tronco respecto de la vertical: un poco inclinado está bien.
  troncoMaximo: 40,
};

export const PROBLEMAS = {
  profundidad: {
    titulo: "Poca profundidad",
    partes: ["brazo", "antebrazo"],
    consejo: "Bajá hasta que los hombros queden apenas por debajo de los codos. Si no llegás, ayudate con una banda elástica o apoyando los pies.",
    peso: 25,
  },
  deMas: {
    titulo: "Bajás de más",
    partes: ["brazo"],
    consejo: "Pará cuando los hombros pasen apenas los codos: más abajo se cargan mucho los hombros.",
    peso: 20,
  },
  sinExtender: {
    titulo: "No estirás los brazos arriba",
    partes: ["brazo", "antebrazo"],
    momento: "fin",
    consejo: "Empezá y terminá cada repetición con los brazos estirados, sin trabar de golpe los codos.",
    peso: 15,
  },
  inclinado: {
    titulo: "Tronco muy inclinado",
    partes: ["tronco"],
    consejo: "Inclinate apenas hacia adelante, lo justo para que los antebrazos queden verticales. Más que eso te desequilibra.",
    peso: 15,
  },
};

const valores = (cuadros, campo) => cuadros.map((c) => c.a?.[campo]).filter((v) => v != null);

export function puntaje(problemas) {
  return Math.max(0, 100 - problemas.reduce((s, p) => s + PROBLEMAS[p.tipo].peso, 0));
}

export function analizarFondos(cuadros, u = UMBRALES) {
  const reps = separarRepeticiones(cuadros, "codo", u);
  const repeticiones = reps.map((rep, i) => {
    const hasta = i + 1 < reps.length ? reps[i + 1].inicio : cuadros.length - 1;
    const abajo = cuadros[rep.fondo].a;
    const arriba = valores(cuadros.slice(rep.fondo, hasta + 1), "codo");
    const medidas = {
      codo: abajo.codo,
      hombro: abajo.hombroBajoCodo,
      codoArriba: arriba.length ? Math.min(...arriba) : null,
      tronco: abajo.tronco,
    };
    const problemas = [];
    if (medidas.hombro != null && medidas.hombro < u.hombroMinimo) {
      problemas.push({ tipo: "profundidad", detalle: `Abajo, los codos llegaron a ${medidas.codo.toFixed(0)}° y los hombros quedaron por encima de ellos.` });
    } else if (medidas.hombro != null && medidas.hombro > u.hombroMaximo) {
      problemas.push({ tipo: "deMas", detalle: `Abajo, los codos llegaron a ${medidas.codo.toFixed(0)}°.` });
    }
    if (medidas.codoArriba != null && medidas.codoArriba > u.codoArribaMaximo) {
      problemas.push({ tipo: "sinExtender", detalle: `Arriba los codos quedaron doblados ${medidas.codoArriba.toFixed(0)}°.` });
    }
    if (Math.abs(medidas.tronco) > u.troncoMaximo) {
      problemas.push({ tipo: "inclinado", detalle: `Abajo, el tronco se inclinó ${Math.abs(medidas.tronco).toFixed(0)}°.` });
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
  if (!valores(cuadros, "codo").length) {
    avisos.push("No vimos bien tus brazos (hombro, codo y muñeca): revisá que se vean de costado durante toda la serie.");
  }
  const conteo = {};
  for (const r of repeticiones) for (const p of r.problemas) conteo[p.tipo] = (conteo[p.tipo] || 0) + 1;
  const principales = Object.entries(conteo).sort((a, b) => b[1] - a[1]).map(([tipo, veces]) => ({ tipo, veces }));
  const total = repeticiones.length
    ? Math.round(repeticiones.reduce((s, r) => s + r.puntaje, 0) / repeticiones.length) : null;
  return { repeticiones, principales, puntaje: total, avisos };
}

// Fondos en banco: las manos en el borde de un banco detrás del cuerpo y
// las piernas adelante. Abajo, los codos en ángulo recto (NASM); bajar
// bastante más carga los hombros.
export const banco = {
  UMBRALES: {
    inicioRep: 30,
    duracionMinimaRep: 0.6, // s
    codoMinimo: 75,          // ° abajo: menos es bajar poco
    hombroMaximo: 0.2,       // hombro por debajo del codo (largos de tronco): más es bajar de más
    codoArribaMaximo: 30,    // ° arriba: casi estirados, sin trabar
    troncoMaximo: 25,        // ° respecto de la vertical
  },
  PROBLEMAS: {
    profundidad: {
      titulo: "Poca profundidad",
      partes: ["brazo", "antebrazo"],
      consejo: "Bajá hasta que los codos queden en ángulo recto, apuntando hacia atrás.",
      peso: 25,
    },
    deMas: {
      titulo: "Bajás de más",
      partes: ["brazo"],
      consejo: "Pará cuando los codos lleguen a 90°: más abajo se cargan mucho los hombros.",
      peso: 25,
    },
    sinExtender: {
      titulo: "No estirás los brazos arriba",
      partes: ["brazo", "antebrazo"],
      momento: "fin",
      consejo: "Subí hasta estirar los brazos, sin trabar de golpe los codos.",
      peso: 15,
    },
    inclinado: {
      titulo: "Te inclinás hacia adelante",
      partes: ["tronco"],
      consejo: "Quedate derecho, con la espalda cerca del banco y los hombros lejos de las orejas.",
      peso: 20,
    },
  },
  analizar(cuadros, u = banco.UMBRALES) {
    const reps = separarRepeticiones(cuadros, "codo", u);
    const pesos = (problemas) => Math.max(0, 100 - problemas.reduce((s, p) => s + banco.PROBLEMAS[p.tipo].peso, 0));
    const repeticiones = reps.map((rep, i) => {
      const hasta = i + 1 < reps.length ? reps[i + 1].inicio : cuadros.length - 1;
      const abajo = cuadros[rep.fondo].a;
      const arriba = valores(cuadros.slice(rep.fondo, hasta + 1), "codo");
      const medidas = {
        codo: abajo.codo,
        hombro: abajo.hombroBajoCodo,
        codoArriba: arriba.length ? Math.min(...arriba) : null,
        tronco: abajo.tronco,
      };
      const problemas = [];
      if (medidas.codo < u.codoMinimo) {
        problemas.push({ tipo: "profundidad", detalle: `Abajo, los codos llegaron a ${medidas.codo.toFixed(0)}° (conviene unos 90°).` });
      } else if (medidas.hombro != null && medidas.hombro > u.hombroMaximo) {
        problemas.push({ tipo: "deMas", detalle: `Abajo, los codos llegaron a ${medidas.codo.toFixed(0)}° y los hombros quedaron muy por debajo de ellos.` });
      }
      if (medidas.codoArriba != null && medidas.codoArriba > u.codoArribaMaximo) {
        problemas.push({ tipo: "sinExtender", detalle: `Arriba los codos quedaron doblados ${medidas.codoArriba.toFixed(0)}°.` });
      }
      if (Math.abs(medidas.tronco) > u.troncoMaximo) {
        problemas.push({ tipo: "inclinado", detalle: `Abajo, el tronco se inclinó ${Math.abs(medidas.tronco).toFixed(0)}°.` });
      }
      return {
        numero: i + 1,
        tInicio: cuadros[rep.inicio].t,
        tFondo: cuadros[rep.fondo].t,
        tFin: cuadros[rep.fin].t,
        problemas,
        medidas,
        puntaje: pesos(problemas),
      };
    });
    const avisos = [];
    if (!valores(cuadros, "codo").length) {
      avisos.push("No vimos bien tus brazos (hombro, codo y muñeca): revisá que se vean de costado durante toda la serie.");
    }
    const conteo = {};
    for (const r of repeticiones) for (const p of r.problemas) conteo[p.tipo] = (conteo[p.tipo] || 0) + 1;
    const principales = Object.entries(conteo).sort((a, b) => b[1] - a[1]).map(([tipo, veces]) => ({ tipo, veces }));
    const total = repeticiones.length
      ? Math.round(repeticiones.reduce((s, r) => s + r.puntaje, 0) / repeticiones.length) : null;
    return { repeticiones, principales, puntaje: total, avisos };
  },
};
