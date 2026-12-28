// Yoga: posturas que se sostienen. No hay repeticiones: se busca el tramo
// más largo del video en la postura y quieto, y se revisa la alineación de
// lo que pasa la mayor parte de ese tiempo (no de un cuadro suelto).
//
// - Silla (Utkatasana): cuánto se doblan las rodillas, el tronco y los talones.
// - Perro boca abajo (Adho Mukha Svanasana): la cadera arriba y la línea de
//   los brazos con la espalda.
//
// Los umbrales son un punto de partida para probar con videos reales y que
// revise un profesor de yoga. Ver docs/criterios-y-fuentes.md.

import { percentil } from "./repeticiones.js";

const valores = (cuadros, campo) => cuadros.map((c) => c.a?.[campo]).filter((v) => v != null);
const puntajeCon = (PROBLEMAS) => (problemas) => Math.max(0, 100 - problemas.reduce((s, p) => s + PROBLEMAS[p.tipo].peso, 0));

export const SOSTENER = {
  duracionMinima: 3, // s: menos no cuenta como postura
  pausaMaxima: 0.5,  // s: cortes cortos (el modelo pierde el cuerpo) no la cortan
  ventanaQuieto: 0.5, // s a cada lado para ver si está quieta
};

/**
 * El tramo más largo en que `enPostura(a)` se cumple y `campo` casi no
 * cambia (rango menor que `quieto` grados en ±ventanaQuieto): {inicio, fin}
 * como índices de `cuadros`, o null.
 */
export function tramoSostenido(cuadros, enPostura, { campo = null, quieto = Infinity } = {}, u = SOSTENER) {
  const valido = cuadros.map((c, i) => {
    if (!c.a || !enPostura(c.a)) return false;
    if (!campo) return true;
    const cerca = [];
    for (let j = i; j >= 0 && c.t - cuadros[j].t <= u.ventanaQuieto; j--) if (cuadros[j].a?.[campo] != null) cerca.push(cuadros[j].a[campo]);
    for (let j = i + 1; j < cuadros.length && cuadros[j].t - c.t <= u.ventanaQuieto; j++) if (cuadros[j].a?.[campo] != null) cerca.push(cuadros[j].a[campo]);
    return Math.max(...cerca) - Math.min(...cerca) < quieto;
  });
  let mejor = null, inicio = null, ultimo = null;
  valido.forEach((ok, i) => {
    if (!ok) return;
    if (inicio == null || cuadros[i].t - cuadros[ultimo].t > u.pausaMaxima) inicio = i;
    ultimo = i;
    if (!mejor || cuadros[i].t - cuadros[inicio].t > cuadros[mejor.fin].t - cuadros[mejor.inicio].t) mejor = { inicio, fin: i };
  });
  return mejor && cuadros[mejor.fin].t - cuadros[mejor.inicio].t >= u.duracionMinima ? mejor : null;
}

/** La postura entera como una sola "repetición", con el formato de los demás análisis. */
function resultado(cuadros, tramo, problemas, medidas, PROBLEMAS, avisos) {
  const unica = {
    numero: 1,
    tInicio: cuadros[tramo.inicio].t,
    tFondo: (cuadros[tramo.inicio].t + cuadros[tramo.fin].t) / 2,
    tFin: cuadros[tramo.fin].t,
    problemas,
    medidas,
    puntaje: puntajeCon(PROBLEMAS)(problemas),
  };
  const principales = problemas.map((p) => ({ tipo: p.tipo, veces: 1 }));
  return { repeticiones: [unica], principales, puntaje: unica.puntaje, avisos, segundos: Math.round(medidas.segundos) };
}

const sinPostura = (avisos = []) => ({ repeticiones: [], principales: [], puntaje: null, avisos, segundos: 0 });

// Unas 5 respiraciones lentas.
const SEGUNDOS_SUGERIDOS = 15;
const avisoTiempo = (s) => (s < SEGUNDOS_SUGERIDOS
  ? [`La sostuviste ${Math.round(s)} segundos. Cuando te sientas firme, probá quedarte unas 5 respiraciones lentas.`] : []);

// ─── Silla ───────────────────────────────────────────────────────────────

/** De pie con las rodillas dobladas y el tronco arriba. */
const enSilla = (a) => a.rodilla > 30 && a.rodilla < 130 && a.tronco > -15 && a.tronco < 75 && a.alturaHombros > 1;

export const silla = {
  UMBRALES: {
    quieto: 12,      // ° de rodilla: más es que se está moviendo (una sentadilla, no la postura)
    musloMaximo: 40, // ° por encima del paralelo: más es que casi no bajó
    troncoMaximo: 50, // ° respecto de la vertical: más es el pecho sobre los muslos
    talonMaximo: 0.07, // igual que en la sentadilla, en largos de tibia
    tibiaMinimaPx: 80,
  },
  PROBLEMAS: {
    poca: {
      titulo: "Rodillas poco dobladas",
      partes: ["muslo"],
      consejo: "Bajá la cadera como si te sentaras en una silla, acercando los muslos al paralelo con el piso, hasta donde puedas sin dolor.",
      peso: 30,
    },
    adelante: {
      titulo: "Pecho sobre los muslos",
      partes: ["tronco"],
      consejo: "Llevá el pecho hacia arriba y la cola hacia abajo: el tronco se inclina un poco, pero no se apoya sobre las piernas.",
      peso: 25,
    },
    talones: {
      titulo: "Se levantan los talones",
      partes: ["tibia", "pie"],
      consejo: "Llevá el peso a los talones: tienen que quedar apoyados. Probá levantar un momento los dedos de los pies.",
      peso: 20,
    },
  },
  analizar(cuadros, u = silla.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enSilla, { campo: "rodilla", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enSilla(c.a));
    // Talones: contra cómo estaba de pie antes (o después) de la postura.
    const dePie = cuadros.filter((c) => c.a && c.a.rodilla < 15);
    const base = percentil(valores(dePie, "alturaTobillo"), 50);
    const tibia = percentil(valores(enPostura, "largoTibiaPx"), 50);
    const tobillo = percentil(valores(enPostura, "alturaTobillo"), 50);
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      muslo: percentil(valores(enPostura, "muslo"), 50),
      tronco: percentil(valores(enPostura, "tronco"), 50),
      talon: base != null && tobillo != null && tibia >= u.tibiaMinimaPx ? tobillo - base : null,
    };
    const problemas = [];
    if (medidas.muslo > u.musloMaximo) {
      problemas.push({ tipo: "poca", detalle: `El muslo quedó ${medidas.muslo.toFixed(0)}° por encima del paralelo.` });
    }
    if (medidas.tronco > u.troncoMaximo) {
      problemas.push({ tipo: "adelante", detalle: `El tronco se inclinó ${medidas.tronco.toFixed(0)}° hacia adelante.` });
    }
    if (medidas.talon != null && medidas.talon > u.talonMaximo) {
      problemas.push({ tipo: "talones", detalle: "Los talones se despegaron del piso." });
    }
    const avisos = avisoTiempo(medidas.segundos);
    if (base == null) avisos.push("No te vimos de pie antes de la postura: no revisamos los talones. Empezá a grabar parado.");
    return resultado(cuadros, tramo, problemas, medidas, silla.PROBLEMAS, avisos);
  },
};

// ─── Perro boca abajo ────────────────────────────────────────────────────

/** Manos y pies en el piso con la cadera como punto más alto. */
const enPerro = (a) => a.alturaCadera > 0.15 && a.tobilloSobreCadera < -0.5 && a.alturaManos != null && a.alturaManos < -0.1 && a.cadera > 45;

export const perro = {
  UMBRALES: {
    quieto: 15,          // ° de cadera
    caderaMinima: 60,    // flexión de cadera: menos es que la cadera quedó baja (casi una plancha)
    caderaMaxima: 135,   // más es que manos y pies quedaron muy cerca
    hombroHundido: 25,   // ° del hombro por debajo de la línea muñeca-cadera
    espaldaRedonda: 20,  // ° por encima
  },
  PROBLEMAS: {
    caderaBaja: {
      titulo: "Cadera baja",
      partes: ["tronco", "muslo"],
      consejo: "Empujá el piso con las manos y llevá la cadera hacia arriba y atrás, hasta que el cuerpo forme una V invertida.",
      peso: 30,
    },
    corta: {
      titulo: "Manos y pies muy cerca",
      partes: ["tronco", "muslo"],
      consejo: "Alejá un poco los pies de las manos: así la espalda se estira y el peso se reparte entre brazos y piernas.",
      peso: 15,
    },
    espaldaRedonda: {
      titulo: "Espalda redondeada",
      partes: ["tronco", "brazo"],
      consejo: "Doblá un poco las rodillas y llevá el pecho hacia los muslos: los brazos y la espalda tienen que formar una línea.",
      peso: 25,
    },
    hombroHundido: {
      titulo: "Pecho hundido",
      partes: ["tronco", "brazo"],
      consejo: "No dejes caer el pecho hacia el piso: llevá las costillas hacia adentro y empujá el piso con las manos, con las orejas a la altura de los brazos.",
      peso: 20,
    },
  },
  analizar(cuadros, u = perro.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enPerro, { campo: "cadera", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enPerro(c.a));
    const lineas = valores(enPostura, "lineaBrazos");
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      cadera: percentil(valores(enPostura, "cadera"), 50),
      lineaBrazos: lineas.length ? percentil(lineas, 50) : null,
      rodilla: percentil(valores(enPostura, "rodilla"), 50),
    };
    const problemas = [];
    if (medidas.cadera < u.caderaMinima) {
      problemas.push({ tipo: "caderaBaja", detalle: `La cadera quedó abierta: ${(180 - medidas.cadera).toFixed(0)}° entre el tronco y las piernas.` });
    } else if (medidas.cadera > u.caderaMaxima) {
      problemas.push({ tipo: "corta", detalle: `La cadera quedó muy cerrada: ${(180 - medidas.cadera).toFixed(0)}° entre el tronco y las piernas.` });
    }
    if (medidas.lineaBrazos != null && medidas.lineaBrazos < -u.espaldaRedonda) {
      problemas.push({ tipo: "espaldaRedonda", detalle: `Los hombros quedaron ${(-medidas.lineaBrazos).toFixed(0)}° por encima de la línea de los brazos.` });
    } else if (medidas.lineaBrazos != null && medidas.lineaBrazos > u.hombroHundido) {
      problemas.push({ tipo: "hombroHundido", detalle: `Los hombros quedaron ${medidas.lineaBrazos.toFixed(0)}° por debajo de la línea de los brazos.` });
    }
    return resultado(cuadros, tramo, problemas, medidas, perro.PROBLEMAS, avisoTiempo(medidas.segundos));
  },
};
