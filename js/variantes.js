// Variantes más fáciles y más difíciles (1.40). Cada escalera va de la forma
// más fácil a la más difícil del mismo movimiento. En la ficha de cada
// ejercicio se muestran los escalones de al lado: así, si algo cuesta, hay
// una forma de empezar, y si sale bien, una forma de seguir.
//
// El orden sigue las progresiones de las guías de entrenamiento (ACE, NSCA):
// menos peso del cuerpo sobre los brazos (flexiones inclinadas y con
// rodillas), menos rango o apoyo (pararse de la silla antes de la
// sentadilla) y después carga o un solo pie (goblet, búlgara).

export const ESCALERAS = [
  ["flexionesInclinadas", "flexionesRodillas", "flexiones"],
  ["pararseSilla", "sentadilla", "sentadillaGoblet", "bulgara"],
  ["zancadaAtras", "estocadas", "bulgara"],
  ["fondosBanco", "fondos"],
  ["dominadasSupinas", "dominadas"],
  ["puenteGluteos", "hipThrust"],
  ["curlSentado", "curl"],
  ["encogimiento", "abdominalCompleto"],
  ["crunchInverso", "elevacionPiernas"],
  ["planchaAlta", "plancha"],
  ["extensionRodilla", "pararseSilla"],
];

const agregar = (lista, id) => { if (!lista.includes(id)) lista.push(id); };

/** Los escalones de al lado: { facil: [...], dificil: [...] }, sin repetir. */
export function vecinos(id) {
  const facil = [];
  const dificil = [];
  for (const escalera of ESCALERAS) {
    const i = escalera.indexOf(id);
    if (i < 0) continue;
    if (i > 0) agregar(facil, escalera[i - 1]);
    if (i < escalera.length - 1) agregar(dificil, escalera[i + 1]);
  }
  return { facil, dificil };
}

export const PUNTAJE_PARA_SUBIR = 85;
export const SESIONES_PARA_SUBIR = 2;

/**
 * Si las últimas dos sesiones de este ejercicio salieron con 85 o más, ya
 * puede probar la forma más difícil. `sesiones` va de la más nueva a la más
 * vieja, como js/historial.js.
 */
export function listoParaSubir(sesiones, id) {
  const propias = sesiones.filter((s) => s.ejercicio === id && s.puntaje != null).slice(0, SESIONES_PARA_SUBIR);
  return propias.length === SESIONES_PARA_SUBIR && propias.every((s) => s.puntaje >= PUNTAJE_PARA_SUBIR);
}
