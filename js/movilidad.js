// Movilidad para personas mayores: fuerza de piernas y equilibrio. Pararse
// de la silla y las puntas de pie son del programa Otago para prevenir
// caídas; el puente de glúteos y la marcha en el lugar, ejercicios de casa
// para la cadera y el equilibrio.
//
// - Pararse de la silla (sit to stand): se cuenta cada vez que se para y se
//   revisa que se pare del todo y que se siente sin dejarse caer. Con los
//   brazos cruzados y 30 segundos de video, da también la prueba de 30
//   segundos (CDC STEADI; Rikli y Jones).
// - Puntas de pie (elevación de talones), agarrado del respaldo de la silla.
// - Puente de glúteos, acostado boca arriba: que la cadera suba hasta la
//   línea hombros-rodillas, sin pasarse, y que baje despacio.
// - Marcha en el lugar: cada paso es una repetición; que la rodilla suba y
//   el cuerpo quede derecho.
// - Extensión de rodilla sentado y flexión de rodilla de pie (Otago): que
//   la rodilla se estire o se doble del todo y que la pierna baje despacio.
// - Subir los brazos al frente (1.39): movilidad de hombros, con los brazos
//   estirados y la espalda quieta.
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

// ─── Puente de glúteos ───────────────────────────────────────────────────

export const puente = {
  UMBRALES: {
    // Repetición: la cadera sube al menos esto (90° menos su desvío de la
    // línea hombro-rodilla, como en el hip thrust).
    inicioRep: 20,
    duracionMinimaRep: 0.8, // s
    // Arriba: hombros, cadera y rodillas en línea (Cleveland Clinic).
    caderaAbajoMaxima: 20, // más abajo: no subió
    caderaArribaMaxima: 15, // más arriba: arquea la zona lumbar
    bajadaMinima: 0.8, // s
  },
  PROBLEMAS: {
    recorrido: {
      titulo: "Subís poco la cadera",
      partes: ["tronco", "muslo"],
      consejo: "Apretá los glúteos y empujá con los talones hasta que los hombros, la cadera y las rodillas queden en una línea. Si te duele, subí menos.",
      peso: 25,
    },
    arqueo: {
      titulo: "Arqueás la espalda",
      partes: ["tronco"],
      consejo: "Subí solo hasta la línea hombros-rodillas: el movimiento sale de la cadera, no de la zona lumbar. Los omóplatos quedan apoyados.",
      peso: 20,
    },
    rapida: {
      titulo: "Bajás de golpe",
      partes: ["tronco", "muslo"],
      momento: "fin",
      consejo: "Quedate un momento arriba y bajá despacio, sin rebotar.",
      peso: 15,
    },
  },
  analizar(cuadros, u = puente.UMBRALES) {
    const conSubida = cuadros.map((c) => (c.a?.caderaHombroRodilla != null
      ? { ...c, a: { ...c.a, subida: 90 - c.a.caderaHombroRodilla } } : c));
    const reps = separarRepeticiones(conSubida, "subida", u);
    const puntaje = puntajeCon(puente.PROBLEMAS);
    const repeticiones = reps.map((rep, i) => {
      const arriba = cuadros[rep.fondo].a;
      // La bajada empieza cuando deja el punto más alto, no al llegar (si se
      // queda un momento arriba, eso no cuenta como bajar despacio).
      let deja = rep.fondo;
      for (let j = rep.fondo; j <= rep.fin; j++) {
        if (conSubida[j].a?.subida != null && conSubida[j].a.subida >= conSubida[rep.fondo].a.subida - 3) deja = j;
      }
      const medidas = { cadera: arriba.caderaHombroRodilla, bajada: cuadros[rep.fin].t - cuadros[deja].t };
      const problemas = [];
      if (medidas.cadera > u.caderaAbajoMaxima) {
        problemas.push({ tipo: "recorrido", detalle: `Arriba, la cadera quedó ${medidas.cadera.toFixed(0)}° por debajo de la línea hombros-rodillas.` });
      } else if (medidas.cadera < -u.caderaArribaMaxima) {
        problemas.push({ tipo: "arqueo", detalle: `Arriba, la cadera subió ${(-medidas.cadera).toFixed(0)}° por encima de la línea hombros-rodillas.` });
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
    const avisos = [];
    const tronco = valores(cuadros, "elevacionTronco");
    if (tronco.length && Math.min(...tronco) > 60) {
      avisos.push("Parece que estás parado: el puente se hace acostado boca arriba, con las rodillas dobladas y los pies apoyados.");
    }
    return resumir(repeticiones, avisos);
  },
};

// ─── Marcha en el lugar ──────────────────────────────────────────────────

export const marcha = {
  UMBRALES: {
    // Repetición: el muslo sube al menos esto desde la vertical (cada paso).
    inicioRep: 20,
    duracionMinimaRep: 0.4, // s
    // Muslo respecto de la vertical en el punto más alto: 90 = horizontal.
    // La guía dice "rodillas altas, hacia el techo"; para empezar, la mitad.
    rodillaMinima: 45,
    troncoMaximo: 15, // ° hacia adelante o atrás
    pasosSugeridos: 20, // HealthLink BC: 20 pasos, hasta llegar a 30
  },
  PROBLEMAS: {
    baja: {
      titulo: "Rodilla baja",
      partes: ["muslo"],
      consejo: "Subí la rodilla hacia el techo, hasta donde puedas sin perder el equilibrio. Con el tiempo, acercá el muslo a la altura de la cadera.",
      peso: 25,
    },
    inclinado: {
      titulo: "Cuerpo inclinado",
      partes: ["tronco"],
      consejo: "Quedate derecho, mirando adelante: no te tires hacia atrás para subir la rodilla. Tené una silla adelante para agarrarte si hace falta.",
      peso: 20,
    },
  },
  analizar(cuadros, u = marcha.UMBRALES) {
    // Cada pierna por separado: una baja mientras la otra sube, así que
    // juntas no vuelven a cero entre paso y paso.
    const reps = ["elevacionIzq", "elevacionDer"]
      .flatMap((campo) => separarRepeticiones(cuadros, campo, u).map((rep) => ({ ...rep, campo })))
      .sort((x, y) => x.fondo - y.fondo);
    const puntaje = puntajeCon(marcha.PROBLEMAS);
    const repeticiones = reps.map((rep, i) => {
      const arriba = cuadros[rep.fondo].a;
      const medidas = { rodilla: arriba[rep.campo], tronco: arriba.tronco };
      const problemas = [];
      if (medidas.rodilla < u.rodillaMinima) {
        problemas.push({ tipo: "baja", detalle: `El muslo subió ${medidas.rodilla.toFixed(0)}° (horizontal es 90°).` });
      }
      if (Math.abs(medidas.tronco) > u.troncoMaximo) {
        problemas.push({ tipo: "inclinado", detalle: `El cuerpo se inclinó ${Math.abs(medidas.tronco).toFixed(0)}°.` });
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
    if (repeticiones.length && repeticiones.length < u.pasosSugeridos) {
      avisos.push(`Contamos ${repeticiones.length} pasos. La guía sugiere unos ${u.pasosSugeridos}, dos veces por día, y de a poco llegar a 30.`);
    }
    return resumir(repeticiones, avisos);
  },
};

// Cuánto tarda en volver desde que deja el punto más alto (si se queda un
// momento arriba, eso no cuenta como bajar despacio).
function bajada(cuadros, rep, campo) {
  let deja = rep.fondo;
  for (let j = rep.fondo; j <= rep.fin; j++) {
    if (cuadros[j].a?.[campo] != null && cuadros[j].a[campo] >= cuadros[rep.fondo].a[campo] - 5) deja = j;
  }
  return cuadros[rep.fin].t - cuadros[deja].t;
}

const minimo = (...v) => { const n = v.filter((x) => x != null); return n.length ? Math.min(...n) : null; };
const maximo = (...v) => { const n = v.filter((x) => x != null); return n.length ? Math.max(...n) : null; };

// ─── Extensión de rodilla sentado ────────────────────────────────────────
// Del programa Otago (fuerza de la parte de adelante del muslo): sentado,
// estirar una pierna todo lo que se pueda y bajarla despacio, 10 con cada
// una. Se mide la rodilla que más se estira: la pierna que sube queda con el
// tobillo más adelante, así que sirve con cualquiera de las dos.

export const extensionRodilla = {
  UMBRALES: {
    // Repetición: la rodilla se estira al menos esto desde sentado (~90°).
    inicioRep: 35,
    duracionMinimaRep: 1, // s
    rodillaArribaMaxima: 25, // ° de flexión arriba: más es no estirarla
    bajadaMinima: 1.5, // s: la guía dice bajar en 4 o 5 segundos
    troncoAtrasMaximo: 15, // ° hacia atrás: "no te tires hacia atrás"
  },
  PROBLEMAS: {
    noEstira: {
      titulo: "No estirás la pierna del todo",
      partes: ["tibia"],
      consejo: "Subí el pie hasta estirar la rodilla todo lo que puedas, sin dolor, y quedate un segundo arriba.",
      peso: 25,
    },
    deGolpe: {
      titulo: "Bajás la pierna de golpe",
      partes: ["tibia"],
      momento: "fin",
      consejo: "Bajá el pie despacio, contando hasta 4: la bajada también fortalece.",
      peso: 20,
    },
    atras: {
      titulo: "Te tirás hacia atrás",
      partes: ["tronco"],
      consejo: "Quedate sentado derecho, con la espalda apoyada si querés, sin echarte hacia atrás para subir la pierna.",
      peso: 15,
    },
  },
  analizar(cuadros, u = extensionRodilla.UMBRALES) {
    const conEstira = cuadros.map((c) => {
      const r = c.a ? minimo(c.a.rodilla, c.a.rodillaDelantera) : null;
      return r != null ? { ...c, a: { ...c.a, estira: 100 - r } } : { ...c, a: null };
    });
    const reps = separarRepeticiones(conEstira, "estira", u);
    const puntaje = puntajeCon(extensionRodilla.PROBLEMAS);
    const repeticiones = reps.map((rep, i) => {
      const arriba = conEstira[rep.fondo].a;
      const medidas = { rodilla: 100 - arriba.estira, bajada: bajada(conEstira, rep, "estira"), tronco: arriba.troncoHaciaPies };
      const problemas = [];
      if (medidas.rodilla > u.rodillaArribaMaxima) {
        problemas.push({ tipo: "noEstira", detalle: `Arriba, la rodilla quedó doblada ${medidas.rodilla.toFixed(0)}°.` });
      }
      if (medidas.bajada < u.bajadaMinima) {
        problemas.push({ tipo: "deGolpe", detalle: `Bajaste en ${medidas.bajada.toFixed(1).replace(".", ",")} s.` });
      }
      if (medidas.tronco != null && medidas.tronco < -u.troncoAtrasMaximo) {
        problemas.push({ tipo: "atras", detalle: `El tronco se fue ${(-medidas.tronco).toFixed(0)}° hacia atrás.` });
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
    const rodillas = valores(conEstira, "estira");
    if (rodillas.length && Math.min(...rodillas) > 50) {
      avisos.push("No vimos las rodillas dobladas como al estar sentado: este ejercicio se hace sentado en una silla, con los pies en el piso.");
    }
    return resumir(repeticiones, avisos);
  },
};

// ─── Flexión de rodilla de pie ───────────────────────────────────────────
// También del programa Otago (fuerza de la parte de atrás del muslo): de pie,
// agarrado de una silla, llevar el talón hacia la cola y bajarlo despacio.
// La pierna que se dobla es la que más flexiona la rodilla; la otra queda
// estirada.

export const flexionRodilla = {
  UMBRALES: {
    inicioRep: 35,
    duracionMinimaRep: 1, // s
    rodillaMinima: 75, // ° de flexión arriba: menos es doblar poco
    musloMaximo: 30, // ° del muslo hacia adelante: más es levantar la rodilla
    bajadaMinima: 1.5, // s
    troncoMaximo: 20, // °: pararse derecho, sin echarse sobre la silla
  },
  PROBLEMAS: {
    poco: {
      titulo: "Doblás poco la rodilla",
      partes: ["tibia"],
      consejo: "Llevá el talón hacia la cola, todo lo que puedas sin dolor.",
      peso: 25,
    },
    musloAdelante: {
      titulo: "La rodilla se va hacia adelante",
      partes: ["muslo"],
      consejo: "Dejá el muslo derecho, apuntando al piso, y que se mueva solo la parte de abajo de la pierna.",
      peso: 20,
    },
    deGolpe: {
      titulo: "Bajás el pie de golpe",
      partes: ["tibia"],
      momento: "fin",
      consejo: "Bajá el pie despacio, contando hasta 4.",
      peso: 15,
    },
    inclinado: {
      titulo: "Te inclinás sobre la silla",
      partes: ["tronco"],
      consejo: "Parate derecho, con las manos apoyadas en el respaldo pero sin echarte encima.",
      peso: 15,
    },
  },
  analizar(cuadros, u = flexionRodilla.UMBRALES) {
    const conDoblez = cuadros.map((c) => {
      const r = c.a ? maximo(c.a.rodilla, c.a.rodillaDelantera, c.a.rodillaTrasera) : null;
      return r != null ? { ...c, a: { ...c.a, doblez: r } } : { ...c, a: null };
    });
    const reps = separarRepeticiones(conDoblez, "doblez", u);
    const puntaje = puntajeCon(flexionRodilla.PROBLEMAS);
    const repeticiones = reps.map((rep, i) => {
      const arriba = conDoblez[rep.fondo].a;
      const medidas = {
        rodilla: arriba.doblez,
        muslo: maximo(arriba.elevacionIzq, arriba.elevacionDer),
        bajada: bajada(conDoblez, rep, "doblez"),
        tronco: arriba.tronco,
      };
      const problemas = [];
      if (medidas.rodilla < u.rodillaMinima) {
        problemas.push({ tipo: "poco", detalle: `La rodilla se dobló ${medidas.rodilla.toFixed(0)}°.` });
      }
      if (medidas.muslo != null && medidas.muslo > u.musloMaximo) {
        problemas.push({ tipo: "musloAdelante", detalle: `El muslo se fue ${medidas.muslo.toFixed(0)}° hacia adelante.` });
      }
      if (medidas.bajada < u.bajadaMinima) {
        problemas.push({ tipo: "deGolpe", detalle: `Bajaste en ${medidas.bajada.toFixed(1).replace(".", ",")} s.` });
      }
      if (Math.abs(medidas.tronco) > u.troncoMaximo) {
        problemas.push({ tipo: "inclinado", detalle: `El cuerpo se inclinó ${Math.abs(medidas.tronco).toFixed(0)}°.` });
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

// ─── Subir los brazos al frente ──────────────────────────────────────────
// (1.39) Movilidad de hombros: de pie (o sentado), con los brazos estirados,
// subirlos por adelante hasta cerca de las orejas y bajarlos despacio. Se
// mide el brazo (hombro-codo) respecto del tronco: 0 = al costado del cuerpo,
// 90 = al frente, 180 = arriba. Si pasa un poco de la vertical, sigue
// contando hacia arriba (190, no -170).

const elevacionBrazo = (a) => (a?.brazo == null ? null : a.brazo < -90 ? a.brazo + 360 : a.brazo);

export const brazosArriba = {
  UMBRALES: {
    inicioRep: 60,
    duracionMinimaRep: 1, // s
    brazoMinimo: 140, // ° arriba: menos es subir poco
    codoMaximo: 35, // ° de flexión del codo arriba: más es doblar los brazos
    atrasMaximo: 10, // ° del tronco hacia atrás arriba: más es arquear la espalda
    bajadaMinima: 1.5, // s
  },
  PROBLEMAS: {
    poco: {
      titulo: "Subís poco los brazos",
      partes: ["brazo"],
      consejo: "Subí los brazos por adelante todo lo que puedas sin dolor, hasta que queden cerca de las orejas.",
      peso: 25,
    },
    codos: {
      titulo: "Doblás los codos",
      partes: ["antebrazo"],
      consejo: "Llevá los brazos estirados, como si sostuvieras un palo de escoba con las dos manos.",
      peso: 15,
    },
    atras: {
      titulo: "Arqueás la espalda",
      partes: ["tronco"],
      consejo: "Dejá el tronco quieto y el abdomen firme: los brazos suben hasta donde llegan sin que la espalda se vaya hacia atrás.",
      peso: 20,
    },
    deGolpe: {
      titulo: "Bajás los brazos de golpe",
      partes: ["brazo"],
      momento: "fin",
      consejo: "Bajá los brazos despacio, contando hasta 4.",
      peso: 15,
    },
  },
  analizar(cuadros, u = brazosArriba.UMBRALES) {
    const conBrazo = cuadros.map((c) => {
      const e = elevacionBrazo(c.a);
      return e != null ? { ...c, a: { ...c.a, elevacion: e } } : { ...c, a: null };
    });
    const reps = separarRepeticiones(conBrazo, "elevacion", u);
    const puntaje = puntajeCon(brazosArriba.PROBLEMAS);
    const repeticiones = reps.map((rep, i) => {
      const arriba = conBrazo[rep.fondo].a;
      const medidas = {
        brazo: arriba.elevacion,
        codo: arriba.codo,
        tronco: arriba.tronco,
        bajada: bajada(conBrazo, rep, "elevacion"),
      };
      const problemas = [];
      if (medidas.brazo < u.brazoMinimo) {
        problemas.push({ tipo: "poco", detalle: `Los brazos subieron ${medidas.brazo.toFixed(0)}° (conviene más de ${u.brazoMinimo}°).` });
      }
      if (medidas.codo != null && medidas.codo > u.codoMaximo) {
        problemas.push({ tipo: "codos", detalle: `Arriba los codos quedaron doblados ${medidas.codo.toFixed(0)}°.` });
      }
      if (medidas.tronco < -u.atrasMaximo) {
        problemas.push({ tipo: "atras", detalle: `El tronco se fue ${(-medidas.tronco).toFixed(0)}° hacia atrás.` });
      }
      if (medidas.bajada < u.bajadaMinima) {
        problemas.push({ tipo: "deGolpe", detalle: `Bajaste en ${medidas.bajada.toFixed(1).replace(".", ",")} s.` });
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
    const avisos = cuadros.some((c) => c.a) && !conBrazo.some((c) => c.a)
      ? ["No vimos bien tu brazo (hombro y codo): revisá que el brazo del lado de la cámara se vea durante toda la serie."] : [];
    return resumir(repeticiones, avisos);
  },
};
