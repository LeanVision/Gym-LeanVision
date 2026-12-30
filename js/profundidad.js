// Profundidad (1.34): cuánto bajás, de 0 a 100 %, mientras grabás y en el
// video para compartir. 0 % es la posición de arriba (de pie, o con los
// brazos estirados) y 100 % es lo que el análisis pide para no marcar "Poca
// profundidad": con el mismo umbral, la barra y el resultado dicen lo mismo.
//
// Sólo en los ejercicios donde bajar es la clave. En los demás (posturas
// que se sostienen, peso muerto, curl…) no hay barra.

import { UMBRALES as SENTADILLA } from "./sentadilla.js";
import { UMBRALES as FLEXIONES } from "./flexiones.js";
import { UMBRALES as ESTOCADAS } from "./estocadas.js";
import { UMBRALES as BANCA } from "./press-banca.js";
import { banco } from "./fondos.js";

// campo: el ángulo de geometria.js que se mira. sentido: +1 si crece al
// bajar (una flexión), -1 si baja al bajar (el muslo respecto del piso).
const muslo = { campo: "muslo", sentido: -1, objetivo: SENTADILLA.musloMaximo };
const rodilla = { campo: "rodillaDelantera", sentido: 1, objetivo: ESTOCADAS.rodillaMinima };
export const PROFUNDIDAD = {
  sentadilla: muslo,
  sentadillaGoblet: muslo,
  estocadas: rodilla,
  bulgara: rodilla,
  zancadaAtras: rodilla,
  flexiones: { campo: "codo", sentido: 1, objetivo: FLEXIONES.codoMinimo },
  flexionesRodillas: { campo: "codo", sentido: 1, objetivo: FLEXIONES.codoMinimo },
  flexionesInclinadas: { campo: "codo", sentido: 1, objetivo: FLEXIONES.codoMinimo },
  pressBanca: { campo: "codo", sentido: 1, objetivo: BANCA.codoMinimo },
  fondosBanco: { campo: "codo", sentido: 1, objetivo: banco.UMBRALES.codoMinimo },
  // En paralelas el criterio es el hombro por debajo del codo, que pasa con
  // los codos a unos 90°: la barra usa ese ángulo como referencia.
  fondos: { campo: "codo", sentido: 1, objetivo: 90 },
};

export const MEDIDOR = {
  // Entre arriba y el objetivo hay por lo menos esto (°): así un primer
  // cuadro ya agachado no deja la barra llena desde el principio.
  tramoMinimo: 45,
  // Por debajo de esto se muestra 0: el temblor del modelo estando quieto.
  quieto: 5,
  // Una repetición empieza al pasar `empieza` % y termina al volver por
  // debajo de `termina` %: ahí queda marcado hasta dónde llegaste.
  empieza: 30,
  termina: 10,
};

/**
 * Medidor de profundidad para un ejercicio, o null si no tiene. `medir(a)`
 * recibe los ángulos de un cuadro (o null) y devuelve
 * {porcentaje, mejor, llego} o null si no se ve la parte que se mide:
 * `mejor` es lo más profundo de la repetición en curso (o de la última).
 */
export function crearMedidor(idEjercicio, u = MEDIDOR) {
  const def = PROFUNDIDAD[idEjercicio];
  if (!def) return null;
  const { campo, sentido, objetivo } = def;
  // Lo más "arriba" que se vio hasta ahora: el 0 %.
  let arriba = null;
  let enRep = false, mejor = 0, ultima = 0;
  return {
    objetivo,
    medir(a) {
      const v = a?.[campo];
      if (v == null || !Number.isFinite(v)) return null;
      arriba = arriba == null ? v : sentido > 0 ? Math.min(arriba, v) : Math.max(arriba, v);
      const tope = objetivo - sentido * u.tramoMinimo;
      const desde = sentido > 0 ? Math.min(arriba, tope) : Math.max(arriba, tope);
      let p = ((v - desde) / (objetivo - desde)) * 100;
      p = Math.round(Math.max(0, Math.min(100, p)));
      if (p < u.quieto) p = 0;
      if (!enRep && p >= u.empieza) { enRep = true; mejor = 0; }
      if (enRep) {
        mejor = Math.max(mejor, p);
        if (p < u.termina) { enRep = false; ultima = mejor; }
      }
      const tope100 = enRep ? mejor : ultima;
      return { porcentaje: p, mejor: tope100, llego: tope100 >= 100 };
    },
  };
}

/** El porcentaje de cada cuadro de una serie ya analizada (null donde no se ve). */
export function profundidades(idEjercicio, cuadros) {
  const medidor = crearMedidor(idEjercicio);
  if (!medidor) return null;
  return cuadros.map((c) => medidor.medir(c.a));
}
