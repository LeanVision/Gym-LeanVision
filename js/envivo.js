// Avisos en vivo (1.33): mientras la persona hace la serie frente a la
// cámara, cuenta las repeticiones y dice qué corregir en cada una. Este
// módulo no toca la cámara ni la pantalla: recibe las poses a medida que
// llegan, reanaliza la serie con el mismo análisis del video y devuelve los
// avisos nuevos. La cámara, el dibujo y la voz están en js/app.js.
//
// Todo pasa en el celular: las imágenes de la cámara no salen de ahí.

export const EN_VIVO = {
  // Cada cuánto se reanaliza lo que va de la serie (s de serie, no de reloj).
  cadaSegundos: 0.4,
  // Una repetición se anuncia cuando pasó esto desde que terminó: así no se
  // anuncia con un error del final que todavía puede cambiar.
  esperaCierre: 0.5,
  // Segundos seguidos viéndote para decir que ya te ve.
  teVeo: 1,
  // Segundos sin verte (después de haberte visto) para avisar.
  perdido: 2,
  // En las posturas que se sostienen: cada cuántos segundos se dice el tiempo.
  cadaTiempo: 10,
  // 1.46, para celulares lentos: se reanaliza solo desde un poco antes de la
  // última repetición anunciada (margen) y como mucho los últimos `ventana`
  // segundos. Antes se reanalizaba la serie entera cada vez y a los pocos
  // minutos el celular no daba abasto.
  margen: 2,
  ventana: 20,
  // Una repetición que termina hasta esto después de la última anunciada es
  // esa misma vista otra vez (el borde de la ventana), no una nueva.
  solape: 0.3,
  // Si el análisis tarda, se espera más entre uno y otro: que no use más de
  // 1 de cada `factorCosto` partes del tiempo.
  factorCosto: 4,
};

/**
 * Sigue una serie en vivo. `analizar(poses)` devuelve el análisis del
 * ejercicio para las poses que van ({repeticiones, segundos, ...}), igual
 * que en el video. `problemas` son los PROBLEMAS del ejercicio (para los
 * títulos) e `isometrico` dice si es una postura que se sostiene.
 *
 * `agregar(pose)` recibe {t, landmarks, mundo} (t en segundos desde que
 * empezó) y devuelve los avisos nuevos:
 *   {tipo: "teVeo"} · {tipo: "perdido"}
 *   {tipo: "rep", numero, puntaje, problema (título o null)}
 *   {tipo: "postura", segundos, problema (título o null), inicio (bool)}
 */
export function crearSeguimiento({ analizar, problemas = {}, isometrico = false }, u = EN_VIVO) {
  const poses = [];
  let ultimoAnalisis = -Infinity;
  let anunciadas = 0;
  let desdeQueTeVe = null; // t desde el que se ve a alguien sin cortes
  let ultimaVezVisto = null;
  let teVio = false;
  let avisoPerdido = false;
  // Posturas: cuándo se dijo el tiempo y el último problema dicho.
  let enPostura = false;
  let tiempoDicho = 0;
  let problemaDicho = null;
  let analisis = null;
  let finAnunciada = -Infinity; // tFin de la última repetición anunciada
  let corte = 0; // desde qué pose se reanaliza
  let costo = 0; // s que tardó el último análisis

  const titulo = (tipo) => problemas[tipo]?.titulo ?? null;

  function agregar(pose) {
    poses.push(pose);
    const eventos = [];
    const { t } = pose;

    // ¿Se ve a alguien?
    if (pose.landmarks) {
      desdeQueTeVe ??= t;
      ultimaVezVisto = t;
      avisoPerdido = false;
      if (!teVio && t - desdeQueTeVe >= u.teVeo) {
        teVio = true;
        eventos.push({ tipo: "teVeo" });
      }
    } else {
      desdeQueTeVe = null;
      if (teVio && !avisoPerdido && ultimaVezVisto != null && t - ultimaVezVisto >= u.perdido) {
        avisoPerdido = true;
        eventos.push({ tipo: "perdido" });
      }
    }

    if (!teVio || t - ultimoAnalisis < Math.max(u.cadaSegundos, costo * u.factorCosto)) return eventos;
    ultimoAnalisis = t;
    // Las posturas miden el tiempo desde el principio: van enteras.
    const desde = isometrico ? -Infinity : Math.max(finAnunciada - u.margen, t - u.ventana);
    while (corte < poses.length - 1 && poses[corte].t < desde) corte++;
    const reloj = performance.now();
    analisis = analizar(corte ? poses.slice(corte) : poses);
    costo = (performance.now() - reloj) / 1000;
    const reps = analisis?.repeticiones ?? [];

    if (isometrico) {
      const rep = reps[0];
      if (!rep) return eventos;
      const segundos = Math.floor(analisis.segundos ?? 0);
      const problema = rep.problemas?.[0] ? titulo(rep.problemas[0].tipo) : null;
      if (!enPostura) {
        enPostura = true;
        tiempoDicho = 0;
        problemaDicho = problema;
        eventos.push({ tipo: "postura", segundos, problema, inicio: true });
      } else if (problema !== problemaDicho || segundos >= tiempoDicho + u.cadaTiempo) {
        if (segundos >= tiempoDicho + u.cadaTiempo) tiempoDicho = segundos - (segundos % u.cadaTiempo);
        problemaDicho = problema;
        eventos.push({ tipo: "postura", segundos, problema, inicio: false });
      }
      return eventos;
    }

    // Repeticiones nuevas, ya cerradas hace un rato.
    for (const rep of reps) {
      if (rep.tFin <= finAnunciada + u.solape) continue;
      if (rep.tFin > t - u.esperaCierre) break;
      anunciadas++;
      finAnunciada = rep.tFin;
      eventos.push({
        tipo: "rep",
        numero: anunciadas,
        puntaje: rep.puntaje,
        problema: rep.problemas?.[0] ? titulo(rep.problemas[0].tipo) : null,
      });
    }
    return eventos;
  }

  return {
    agregar,
    get poses() { return poses; },
    get analisis() { return analisis; },
    get repeticiones() { return anunciadas; },
    get teVio() { return teVio; },
  };
}

/** Lo que dice la voz (y se muestra en la pantalla) para cada aviso. */
export function frase(evento) {
  switch (evento.tipo) {
    case "teVeo": return "Te veo. Arrancá cuando quieras.";
    case "perdido": return "No te veo. Volvé al cuadro.";
    case "rep":
      return evento.problema ? `${evento.numero}. ${evento.problema}.` : `${evento.numero}. Bien.`;
    case "postura": {
      if (evento.inicio) return evento.problema ? `Ahí está. ${evento.problema}.` : "Ahí está. Sostené.";
      const tiempo = evento.segundos ? `${evento.segundos} segundos.` : "";
      return [tiempo, evento.problema ? `${evento.problema}.` : ""].filter(Boolean).join(" ") || "Bien.";
    }
    default: return "";
  }
}

/** La voz en castellano que mejor suena: primero la de Argentina, después la latina. */
export function elegirVoz(voces) {
  const es = voces.filter((v) => /^es\b|^es[-_]/i.test(v.lang));
  const orden = ["es-AR", "es-419", "es-US", "es-MX", "es-ES"];
  for (const lang of orden) {
    const v = es.find((x) => x.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
    if (v) return v;
  }
  return es[0] ?? null;
}
