// Movilidad para personas mayores: dos ejercicios de fuerza de piernas con
// una silla, del programa Otago para prevenir caídas.
//
// - Pararse de la silla (sit to stand): se cuenta cada vez que se para y se
//   revisa que se pare del todo y que se siente sin dejarse caer. Con los
//   brazos cruzados y 30 segundos de video, da también la prueba de 30
//   segundos (CDC STEADI; Rikli y Jones).
// - Puntas de pie (elevación de talones), agarrado del respaldo de la silla.
//
// Los umbrales son un punto de partida para probar con videos reales y que
// revise un kinesiólogo. Ver docs/criterios-y-fuentes.md.

import { percentil, separarRepeticiones } from "./repeticiones.js";

const valores = (cuadros, campo) => cuadros.map((c) => c.a?.[campo]).filter((v) => v != null);
const puntajeCon = (PROBLEMAS) => (problemas) => Math.max(0, 100 - problemas.reduce((s, p) => s + PROBLEMAS[p.tipo].peso, 0));

function resumir(repeticiones, avisos) {
  const conteo = {};
  for (const r of repeticiones) for (const p of r.problemas) conteo[p.tipo] = (conteo[p.tipo] || 0) + 1;
  const principales = Object.entries(conteo).sort((a, b) => b[1] - a[1]).map(([tipo, veces]) => ({ tipo, veces }));
  const puntaje = repeticiones.length
    ? Math.round(repeticiones.reduce((s, r) => s + r.puntaje, 0) / repeticiones.length) : null;
  return { repeticiones, principales, puntaje, avisos };
}

/** Promedio móvil de ±`ventana` cuadros, sin contar los huecos. */
function suavizar(serie, ventana) {
  return serie.map((_, i) => {
    let suma = 0, n = 0;
    for (let j = i - ventana; j <= i + ventana; j++) {
      if (j >= 0 && j < serie.length && serie[j] != null) { suma += serie[j]; n++; }
    }
    return serie[i] == null || !n ? null : suma / n;
  });
}

const fpsDe = (cuadros) => (cuadros.length > 1 ? (cuadros.length - 1) / (cuadros.at(-1).t - cuadros[0].t) : 15);

// ─── Pararse de la silla ─────────────────────────────────────────────────

// Lo que se espera en la prueba de 30 segundos para conservar la autonomía
// (Rikli y Jones, 2013; citado por el Shirley Ryan AbilityLab). Se muestra
// como referencia, no como diagnóstico.
export const REFERENCIA_30S = "Como referencia (Rikli y Jones), para conservar la autonomía se esperan unas 15 (mujeres) y 16 o 17 (hombres) entre los 60 y 69 años; 13 o 14 y 14 o 15 entre los 70 y 79; 11 o 12 y 11 a 13 entre los 80 y 89; y 9 entre los 90 y 94. Si quedás por debajo para tu edad, conviene comentarlo con tu médico o kinesiólogo.";

export const pararse = {
  UMBRALES: {
    // Rodilla (flexión): sentado en una silla común queda a unos 90°; parado, cerca de 0.
    sentado: 65,      // al menos esto en algún momento = estuvo sentado
    cruce: 45,        // por debajo de esto ya va más de la mitad del camino hacia arriba
    rodillaParado: 20, // en el punto más alto, a lo sumo esto = se paró del todo
    caderaParado: 25,
    // Desde que deja de estar parado hasta que queda sentado: menos es dejarse caer.
    bajadaMinima: 0.5, // s
    // Manos por debajo de esto (en largos de tronco desde el hombro) mientras
    // se para = se ayudó con las manos en los muslos o en la silla. Con los
    // brazos cruzados sobre el pecho quedan a unos -0,3 a -0,5.
    manos: -0.75,
    duracionPrueba: 30, // s
  },
  PROBLEMAS: {
    noParado: {
      titulo: "No te paraste del todo",
      partes: ["muslo", "tronco"],
      consejo: "Terminá cada vez bien derecho: rodillas y cadera estiradas, mirando adelante, antes de volver a sentarte.",
      peso: 30,
    },
    deGolpe: {
      titulo: "Te sentaste de golpe",
      partes: ["muslo"],
      momento: "fin",
      consejo: "Bajá despacio hasta apoyar la cola en la silla, sin dejarte caer. Si te cuesta, ayudate con las manos en los apoyabrazos.",
      peso: 20,
    },
  },

  /**
   * Las veces que se paró: [{inicio, cruce, fondo, fin, terminada}] como
   * índices de `cuadros`. `fondo` es el punto más alto (rodilla más estirada);
   * `fin`, cuando vuelve a quedar sentado (o el último cuadro si el video
   * termina parado).
   */
  separar(cuadros, u = pararse.UMBRALES) {
    const rodilla = suavizar(cuadros.map((c) => c.a?.rodilla ?? null), Math.max(1, Math.round(fpsDe(cuadros) * 0.1)));
    const tramos = []; // [a, b]: cuadros seguidos (con huecos) por debajo del cruce
    let a = null, b = null;
    rodilla.forEach((r, i) => {
      if (r == null) return;
      if (r < u.cruce) {
        if (a == null) a = i;
        b = i;
      } else if (a != null) {
        tramos.push([a, b]);
        a = b = null;
      }
    });
    if (a != null) tramos.push([a, b]);
    const maximo = (desde, hasta) => {
      let m = null;
      for (let i = desde; i <= hasta; i++) if (rodilla[i] != null && (m == null || rodilla[i] > rodilla[m])) m = i;
      return m;
    };
    const levantadas = [];
    tramos.forEach(([a, b], k) => {
      const antes = maximo(k ? tramos[k - 1][1] + 1 : 0, a - 1);
      if (antes == null || rodilla[antes] < u.sentado) return; // no venía sentado
      // Empieza cuando deja el punto más sentado (el último cuadro a menos de 5° de él).
      let inicio = antes;
      for (let i = antes; i < a; i++) if (rodilla[i] != null && rodilla[i] >= rodilla[antes] - 5) inicio = i;
      let fondo = a;
      for (let i = a; i <= b; i++) if (rodilla[i] != null && rodilla[i] < rodilla[fondo]) fondo = i;
      const despues = maximo(b + 1, k + 1 < tramos.length ? tramos[k + 1][0] - 1 : rodilla.length - 1);
      const terminada = despues != null && rodilla[despues] >= u.sentado;
      let fin = rodilla.length - 1;
      if (terminada) {
        fin = despues;
        for (let i = b + 1; i <= despues; i++) if (rodilla[i] != null && rodilla[i] >= rodilla[despues] - 5) { fin = i; break; }
      }
      levantadas.push({ inicio, cruce: a, fondo, fin, terminada });
    });
    return levantadas;
  },

  analizar(cuadros, u = pararse.UMBRALES) {
    const levantadas = pararse.separar(cuadros, u);
    const puntaje = puntajeCon(pararse.PROBLEMAS);
    let conManos = 0, sinDatoManos = 0;
    const repeticiones = levantadas.map((l, i) => {
      const fondo = cuadros[l.fondo].a;
      // Cuándo deja de estar parado: el último cuadro cerca del punto más alto.
      let bajaDesde = l.fondo;
      for (let j = l.fondo; j <= l.fin; j++) if (cuadros[j].a?.rodilla != null && cuadros[j].a.rodilla <= fondo.rodilla + 10) bajaDesde = j;
      const manos = valores(cuadros.slice(l.inicio, l.fondo + 1), "alturaManos");
      const medidas = {
        rodilla: fondo.rodilla,
        cadera: fondo.cadera,
        subida: cuadros[l.fondo].t - cuadros[l.inicio].t,
        bajada: l.terminada ? cuadros[l.fin].t - cuadros[bajaDesde].t : null,
        manos: manos.length ? Math.min(...manos) : null,
      };
      const problemas = [];
      if (medidas.rodilla > u.rodillaParado || medidas.cadera > u.caderaParado) {
        problemas.push({ tipo: "noParado", detalle: `En el punto más alto, la rodilla quedó doblada ${medidas.rodilla.toFixed(0)}° y la cadera ${medidas.cadera.toFixed(0)}°.` });
      }
      if (medidas.bajada != null && medidas.bajada < u.bajadaMinima) {
        problemas.push({ tipo: "deGolpe", detalle: `Te sentaste en ${medidas.bajada.toFixed(1).replace(".", ",")} s.` });
      }
      if (medidas.manos == null) sinDatoManos++;
      else if (medidas.manos < u.manos) conManos++;
      return {
        numero: i + 1,
        tInicio: cuadros[l.inicio].t,
        tCruce: cuadros[l.cruce].t,
        tFondo: cuadros[l.fondo].t,
        tFin: cuadros[l.fin].t,
        usoManos: medidas.manos != null && medidas.manos < u.manos,
        problemas,
        medidas,
        puntaje: puntaje(problemas),
      };
    });

    const avisos = [];
    if (conManos) {
      avisos.push(`Te ayudaste con las manos en ${conManos} de ${repeticiones.length}. Está bien al principio: de a poco probá con una mano y después con los brazos cruzados sobre el pecho.`);
    }
    // Prueba de 30 segundos: desde que empieza a pararse la primera vez.
    let conteo = null;
    if (repeticiones.length) {
      const t0 = repeticiones[0].tInicio;
      const duro = cuadros.at(-1).t - t0;
      if (duro >= u.duracionPrueba - 1) {
        // Cuenta la que a los 30 s ya iba más de la mitad del camino.
        const enPrueba = repeticiones.filter((r) => r.tCruce <= t0 + u.duracionPrueba);
        if (enPrueba.some((r) => r.usoManos)) {
          avisos.push("Para la prueba de 30 segundos, los brazos van cruzados sobre el pecho todo el tiempo. Si te ayudás con las manos, esa vez no cuenta.");
        }
        conteo = enPrueba.filter((r) => !r.usoManos && !r.problemas.some((p) => p.tipo === "noParado")).length;
        if (sinDatoManos === repeticiones.length) {
          avisos.push(`En los primeros 30 segundos te paraste del todo ${conteo} ${conteo === 1 ? "vez" : "veces"}. No pudimos ver tus manos: para la prueba, tienen que quedar cruzadas sobre el pecho.`);
        } else {
          avisos.push(`En los primeros 30 segundos te paraste del todo ${conteo} ${conteo === 1 ? "vez" : "veces"} sin ayudarte con las manos. ${REFERENCIA_30S}`);
        }
      }
    }
    return { ...resumir(repeticiones, avisos), conteo };
  },
};

// ─── Puntas de pie ───────────────────────────────────────────────────────

export const talones = {
  UMBRALES: {
    // La altura del tobillo sobre la punta del pie (ver geometria.js), en
    // centésimos de largo de tibia: sube cuando se despega el talón.
    inicioRep: 5,           // 0,05 tibias (unos 2 cm): menos es temblor del modelo
    duracionMinimaRep: 0.6, // s
    subidaMinima: 9,        // 0,09 tibias (unos 3,5 cm): menos es una subida corta
    rodillaMaxima: 25,      // rodilla doblada en el punto más alto
    troncoMaximo: 20,       // cuerpo inclinado hacia la silla
    bajadaMinima: 1,        // s
    // Igual que en la sentadilla: con la tibia muy chica en la imagen, el
    // temblor del modelo es del tamaño de la subida y no se puede medir.
    tibiaMinimaPx: 80,
  },
  PROBLEMAS: {
    corta: {
      titulo: "Subiste poco",
      partes: ["pie"],
      consejo: "Subí en puntas de pie todo lo que puedas sin dolor, despacio, y quedate un momento arriba.",
      peso: 30,
    },
    rodillas: {
      titulo: "Rodillas dobladas",
      partes: ["muslo", "tibia"],
      consejo: "Mantené las rodillas estiradas (sin trabarlas): el que empuja es el tobillo.",
      peso: 20,
    },
    inclinado: {
      titulo: "Cuerpo inclinado hacia la silla",
      partes: ["tronco"],
      consejo: "Quedate derecho, con el peso sobre los pies. Las manos en el respaldo son para el equilibrio, no para colgarte.",
      peso: 15,
    },
    rapida: {
      titulo: "Bajada muy rápida",
      partes: ["pie"],
      momento: "fin",
      consejo: "Bajá los talones despacio, en unos 2 segundos, hasta apoyarlos.",
      peso: 15,
    },
  },
  analizar(cuadros, u = talones.UMBRALES) {
    const tibia = percentil(valores(cuadros, "largoTibiaPx"), 50);
    if (tibia != null && tibia < u.tibiaMinimaPx) {
      return { ...resumir([], ["En el video te vemos muy chica o chico (o tiene poca resolución): así no se puede medir cuánto subís. Grabá en mayor calidad o acercá el celular, que se vean bien los pies."]) };
    }
    const conTalon = cuadros.map((c) => ({ t: c.t, a: c.a && c.a.alturaTobillo != null ? { ...c.a, talon: c.a.alturaTobillo * 100 } : null }));
    const reps = separarRepeticiones(conTalon, "talon", u);
    const puntaje = puntajeCon(talones.PROBLEMAS);
    const repeticiones = reps.map((rep, i) => {
      const arriba = conTalon[rep.fondo].a;
      const medidas = {
        subida: arriba.talon - conTalon[rep.inicio].a.talon,
        rodilla: arriba.rodilla,
        tronco: arriba.tronco,
        bajada: cuadros[rep.fin].t - cuadros[rep.fondo].t,
      };
      const problemas = [];
      if (medidas.subida < u.subidaMinima) {
        problemas.push({ tipo: "corta", detalle: "El talón subió poco desde el piso." });
      }
      if (medidas.rodilla > u.rodillaMaxima) {
        problemas.push({ tipo: "rodillas", detalle: `Arriba, la rodilla quedó doblada ${medidas.rodilla.toFixed(0)}°.` });
      }
      if (Math.abs(medidas.tronco) > u.troncoMaximo) {
        problemas.push({ tipo: "inclinado", detalle: `El cuerpo se inclinó ${Math.abs(medidas.tronco).toFixed(0)}°.` });
      }
      if (medidas.bajada < u.bajadaMinima) {
        problemas.push({ tipo: "rapida", detalle: `Bajaste en ${medidas.bajada.toFixed(1).replace(".", ",")} s.` });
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
    return resumir(repeticiones, []);
  },
};
