// Yoga: posturas que se sostienen. No hay repeticiones: se busca el tramo
// más largo del video en la postura y quieto, y se revisa la alineación de
// lo que pasa la mayor parte de ese tiempo (no de un cuadro suelto).
//
// - Silla (Utkatasana): cuánto se doblan las rodillas, el tronco y los talones.
// - Perro boca abajo (Adho Mukha Svanasana): la cadera arriba y la línea de
//   los brazos con la espalda.
// - Guerrero I (Virabhadrasana I): la rodilla de adelante doblada y sobre el
//   tobillo, la pierna de atrás estirada y el tronco arriba.
// - Cobra (Bhujangasana): el pecho arriba con la cadera apoyada, los codos
//   apenas doblados y el cuello largo.
// - Niño (Balasana): la cola hacia los talones, el pecho sobre los muslos y
//   la frente abajo.
// - Puente (Setu Bandha Sarvangasana): la cadera arriba, en la línea
//   hombros-rodillas, y los pies cerca de la cola.
// - Pinza sentada (Paschimottanasana, 1.39): sentado con las piernas
//   estiradas, el tronco que baja desde la cadera hacia las piernas.
// - Bote (Navasana, 1.39): sentado en equilibrio, el tronco y las piernas
//   arriba formando una V.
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

// ─── Guerrero I ──────────────────────────────────────────────────────────

/** De pie, con una pierna adelante doblada y la otra atrás casi estirada. */
const enGuerrero = (a) => a.rodillaDelantera != null && a.rodillaTrasera != null
  && a.rodillaDelantera > 30 && a.rodillaDelantera < 140 && a.rodillaTrasera < 50 && a.alturaHombros > 0.8;

export const guerrero = {
  UMBRALES: {
    quieto: 12,          // ° de la rodilla de adelante
    rodillaMinima: 50,   // flexión de la rodilla de adelante: menos es poco doblada (la meta es ~90°)
    tibiaMaxima: 20,     // tibia de adelante inclinada hacia adelante: la rodilla pasa el tobillo
    traseraMaxima: 25,   // flexión de la rodilla de atrás
    troncoMaximo: 30,    // ° respecto de la vertical
  },
  PROBLEMAS: {
    poca: {
      titulo: "Rodilla de adelante poco doblada",
      partes: ["muslo"],
      consejo: "Doblá la rodilla de adelante llevando el muslo hacia el paralelo con el piso, hasta donde puedas sin dolor. Si hace falta, alargá el paso.",
      peso: 25,
    },
    rodillaAdelante: {
      titulo: "La rodilla pasa el tobillo",
      partes: ["tibia"],
      consejo: "Cuidá la rodilla: tiene que quedar arriba del tobillo, no más adelante. Alargá un poco el paso.",
      peso: 25,
    },
    piernaAtras: {
      titulo: "Pierna de atrás doblada",
      partes: ["muslo", "tibia"],
      consejo: "Estirá la pierna de atrás empujando el piso con el talón, con el pie a unos 45°.",
      peso: 20,
    },
    inclinado: {
      titulo: "Tronco inclinado",
      partes: ["tronco"],
      consejo: "Llevá el tronco hacia arriba, con los hombros sobre la cadera y el mentón paralelo al piso.",
      peso: 20,
    },
  },
  analizar(cuadros, u = guerrero.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enGuerrero, { campo: "rodillaDelantera", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enGuerrero(c.a));
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      rodilla: percentil(valores(enPostura, "rodillaDelantera"), 50),
      tibia: percentil(valores(enPostura, "tibiaDelantera"), 50),
      trasera: percentil(valores(enPostura, "rodillaTrasera"), 50),
      tronco: percentil(valores(enPostura, "tronco"), 50),
    };
    const problemas = [];
    if (medidas.rodilla < u.rodillaMinima) {
      problemas.push({ tipo: "poca", detalle: `La rodilla de adelante quedó doblada ${medidas.rodilla.toFixed(0)}° (la meta es unos 90°).` });
    }
    if (medidas.tibia > u.tibiaMaxima) {
      problemas.push({ tipo: "rodillaAdelante", detalle: `La tibia de adelante se inclinó ${medidas.tibia.toFixed(0)}° hacia adelante.` });
    }
    if (medidas.trasera > u.traseraMaxima) {
      problemas.push({ tipo: "piernaAtras", detalle: `La rodilla de atrás quedó doblada ${medidas.trasera.toFixed(0)}°.` });
    }
    if (Math.abs(medidas.tronco) > u.troncoMaximo) {
      problemas.push({ tipo: "inclinado", detalle: `El tronco se inclinó ${Math.abs(medidas.tronco).toFixed(0)}°.` });
    }
    return resultado(cuadros, tramo, problemas, medidas, guerrero.PROBLEMAS, avisoTiempo(medidas.segundos));
  },
};

// ─── Cobra ───────────────────────────────────────────────────────────────

/** Boca abajo, con las piernas en el piso, las manos abajo y el pecho arriba. */
const enCobra = (a) => a.elevacionTronco > 10 && a.elevacionTronco < 75 && Math.abs(a.tobilloSobreCadera) < 0.4
  && a.alturaManos != null && a.alturaManos < -0.3 && a.caderaSobreRodilla < 0.6;

export const cobra = {
  UMBRALES: {
    quieto: 10,         // ° de elevación del tronco
    codoMinimo: 8,      // flexión del codo: menos es brazos trabados (Yoga Journal: "al menos un poco doblados")
    caderaMaxima: 0.25, // cadera sobre la rodilla, en tibias: más es la cadera despegada
    cuelloMaximo: 30,   // ° de la cabeza hacia atrás respecto del tronco
  },
  PROBLEMAS: {
    codos: {
      titulo: "Brazos trabados",
      partes: ["brazo", "antebrazo"],
      consejo: "Dejá los codos un poco doblados y cerca del cuerpo: el pecho sube con la espalda, no empujando con los brazos.",
      peso: 20,
    },
    cadera: {
      titulo: "Cadera despegada",
      partes: ["tronco", "muslo"],
      consejo: "Dejá la cadera y los muslos apoyados en el piso, con los empeines empujando. Si sentís la zona lumbar apretada, subí menos.",
      peso: 25,
    },
    cuello: {
      titulo: "Cuello hacia atrás",
      partes: ["cuello"],
      consejo: "Alargá la nuca y mirá adelante y un poco abajo: subí el esternón, no el mentón.",
      peso: 20,
    },
  },
  analizar(cuadros, u = cobra.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enCobra, { campo: "elevacionTronco", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enCobra(c.a));
    const codos = valores(enPostura, "codo");
    const cabezas = valores(enPostura, "cabeza");
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      tronco: percentil(valores(enPostura, "elevacionTronco"), 50),
      codo: codos.length ? percentil(codos, 50) : null,
      cadera: percentil(valores(enPostura, "caderaSobreRodilla"), 50),
      cabeza: cabezas.length ? percentil(cabezas, 50) : null,
    };
    const problemas = [];
    if (medidas.codo != null && medidas.codo < u.codoMinimo) {
      problemas.push({ tipo: "codos", detalle: `Los codos quedaron casi rectos: ${medidas.codo.toFixed(0)}°.` });
    }
    if (medidas.cadera > u.caderaMaxima) {
      problemas.push({ tipo: "cadera", detalle: "La cadera se despegó del piso." });
    }
    if (medidas.cabeza != null && medidas.cabeza < -u.cuelloMaximo) {
      problemas.push({ tipo: "cuello", detalle: `La cabeza se fue ${(-medidas.cabeza).toFixed(0)}° hacia atrás respecto de la espalda.` });
    }
    return resultado(cuadros, tramo, problemas, medidas, cobra.PROBLEMAS, avisoTiempo(medidas.segundos));
  },
};

// ─── Postura del niño ────────────────────────────────────────────────────

/** De rodillas, sentado sobre los talones y con el tronco doblado sobre los muslos. */
const enNino = (a) => a.rodilla > 110 && a.cadera > 100;

export const nino = {
  UMBRALES: {
    quieto: 12,        // ° de cadera
    rodillaMinima: 135, // ° de flexión: menos es la cola lejos de los talones
    caderaMinima: 130,  // ° de flexión: menos es el pecho lejos de los muslos
    cabezaMaxima: 20,   // ° por encima de la línea de la espalda: la cabeza levantada
    segundosSugeridos: 30,
  },
  PROBLEMAS: {
    cola: {
      titulo: "La cola lejos de los talones",
      partes: ["muslo", "tibia"],
      consejo: "Llevá la cola hacia los talones, sin forzar. Si te molestan las rodillas, poné una manta doblada en el hueco de las rodillas.",
      peso: 25,
    },
    pecho: {
      titulo: "El pecho no baja",
      partes: ["tronco"],
      consejo: "Al soltar el aire, dejá caer el pecho entre los muslos o sobre ellos. Si no llegás cómodo, apoyá el pecho en un almohadón.",
      peso: 20,
    },
    cabeza: {
      titulo: "Cabeza levantada",
      partes: ["cuello"],
      consejo: "Apoyá la frente en el piso, en un bloque o en una manta doblada, y dejá el cuello largo y suelto.",
      peso: 15,
    },
  },
  analizar(cuadros, u = nino.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enNino, { campo: "cadera", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enNino(c.a));
    const cabezas = valores(enPostura, "cabeza");
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      rodilla: percentil(valores(enPostura, "rodilla"), 50),
      cadera: percentil(valores(enPostura, "cadera"), 50),
      cabeza: cabezas.length ? percentil(cabezas, 50) : null,
    };
    const problemas = [];
    if (medidas.rodilla < u.rodillaMinima) {
      problemas.push({ tipo: "cola", detalle: `Las rodillas quedaron dobladas ${medidas.rodilla.toFixed(0)}°: la cola no llegó a los talones.` });
    }
    if (medidas.cadera < u.caderaMinima) {
      problemas.push({ tipo: "pecho", detalle: `La cadera quedó doblada ${medidas.cadera.toFixed(0)}°: el pecho quedó lejos de los muslos.` });
    }
    if (medidas.cabeza != null && medidas.cabeza < -u.cabezaMaxima) {
      problemas.push({ tipo: "cabeza", detalle: `La cabeza quedó ${(-medidas.cabeza).toFixed(0)}° por encima de la línea de la espalda.` });
    }
    const avisos = medidas.segundos < u.segundosSugeridos
      ? [`La sostuviste ${Math.round(medidas.segundos)} segundos. Es una postura de descanso: podés quedarte de 30 segundos a unos minutos.`] : [];
    return resultado(cuadros, tramo, problemas, medidas, nino.PROBLEMAS, avisos);
  },
};

// ─── Puente ──────────────────────────────────────────────────────────────

/** Boca arriba, con los pies apoyados y la cadera despegada del piso. */
const enPuente = (a) => a.caderaHombroRodilla != null && a.caderaHombroRodilla < 45 && a.elevacionTronco < 60 && a.rodilla > 40;

export const puente = {
  UMBRALES: {
    quieto: 10,             // ° de la cadera respecto de la línea
    caderaAbajoMaxima: 15,  // ° por debajo de la línea hombros-rodillas: no subió
    caderaArribaMaxima: 20, // ° por encima: arquea la zona lumbar
    rodillaMinima: 60,      // ° de flexión: menos es los pies muy lejos de la cola
  },
  PROBLEMAS: {
    baja: {
      titulo: "Cadera baja",
      partes: ["tronco", "muslo"],
      consejo: "Empujá con los pies y subí la cadera hasta que los hombros, la cadera y las rodillas queden en una línea.",
      peso: 30,
    },
    arqueo: {
      titulo: "Arqueás la espalda",
      partes: ["tronco"],
      consejo: "Subí desde el pubis, no desde el ombligo: alargá la cola hacia las rodillas sin hundir la zona lumbar.",
      peso: 20,
    },
    piesLejos: {
      titulo: "Pies lejos de la cola",
      partes: ["tibia"],
      consejo: "Acercá los talones a la cola, lo más que puedas cómodo, con los pies al ancho de la cadera.",
      peso: 15,
    },
  },
  analizar(cuadros, u = puente.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enPuente, { campo: "caderaHombroRodilla", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enPuente(c.a));
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      cadera: percentil(valores(enPostura, "caderaHombroRodilla"), 50),
      rodilla: percentil(valores(enPostura, "rodilla"), 50),
    };
    const problemas = [];
    if (medidas.cadera > u.caderaAbajoMaxima) {
      problemas.push({ tipo: "baja", detalle: `La cadera quedó ${medidas.cadera.toFixed(0)}° por debajo de la línea hombros-rodillas.` });
    } else if (medidas.cadera < -u.caderaArribaMaxima) {
      problemas.push({ tipo: "arqueo", detalle: `La cadera subió ${(-medidas.cadera).toFixed(0)}° por encima de la línea hombros-rodillas.` });
    }
    if (medidas.rodilla < u.rodillaMinima) {
      problemas.push({ tipo: "piesLejos", detalle: `Las rodillas quedaron dobladas ${medidas.rodilla.toFixed(0)}°: los pies quedaron lejos.` });
    }
    return resultado(cuadros, tramo, problemas, medidas, puente.PROBLEMAS, avisoTiempo(medidas.segundos));
  },
};

// ─── Pinza sentada ───────────────────────────────────────────────────────

/** Sentado con las piernas adelante (los tobillos a la altura de la cadera) y los hombros arriba de la cadera. */
const enPinza = (a) => Math.abs(a.tobilloSobreCadera) < 0.6 && a.rodilla < 70 && a.cadera > 60 && a.elevacionTronco > 0;

export const pinza = {
  UMBRALES: {
    quieto: 12,          // ° de cadera
    caderaMinima: 115,   // ° de flexión: menos es el tronco casi derecho
    rodillaMaxima: 45,   // ° de flexión: más es las piernas muy dobladas
  },
  PROBLEMAS: {
    derecho: {
      titulo: "El tronco no baja",
      partes: ["tronco"],
      consejo: "Inclinate desde la cadera, llevando el pecho hacia los pies, no la cabeza hacia las rodillas. Sentarte en el borde de una manta doblada ayuda.",
      peso: 25,
    },
    rodillas: {
      titulo: "Piernas muy dobladas",
      partes: ["tibia"],
      consejo: "Doblar un poco las rodillas está bien, pero así el estiramiento se va de la parte de atrás de las piernas. Estiralas de a poco, con un almohadón debajo si hace falta.",
      peso: 15,
    },
  },
  analizar(cuadros, u = pinza.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enPinza, { campo: "cadera", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enPinza(c.a));
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      cadera: percentil(valores(enPostura, "cadera"), 50),
      rodilla: percentil(valores(enPostura, "rodilla"), 50),
    };
    const problemas = [];
    if (medidas.cadera < u.caderaMinima) {
      problemas.push({ tipo: "derecho", detalle: `La cadera quedó doblada ${medidas.cadera.toFixed(0)}°: el tronco quedó casi derecho.` });
    }
    if (medidas.rodilla > u.rodillaMaxima) {
      problemas.push({ tipo: "rodillas", detalle: `Las rodillas quedaron dobladas ${medidas.rodilla.toFixed(0)}°.` });
    }
    return resultado(cuadros, tramo, problemas, medidas, pinza.PROBLEMAS, avisoTiempo(medidas.segundos));
  },
};

// ─── Bote ────────────────────────────────────────────────────────────────

/** Sentado con el tronco y los muslos despegados del piso, formando una V. */
const enBote = (a) => a.elevacionTronco > 15 && a.elevacionPiernas > 10 && a.cadera > 40 && a.cadera < 150;

export const bote = {
  UMBRALES: {
    quieto: 12,           // ° de cadera
    troncoMinimo: 45,     // ° del tronco sobre el piso: menos es tirarse atrás
    piernasMinimas: 30,   // ° de los muslos sobre el piso: menos es las piernas bajas
  },
  PROBLEMAS: {
    atras: {
      titulo: "Te tirás muy atrás",
      partes: ["tronco"],
      consejo: "Llevá el pecho hacia adelante y arriba, apoyado en los isquiones (los huesos de la cola), no en la parte de abajo de la espalda.",
      peso: 25,
    },
    piernasBajas: {
      titulo: "Piernas bajas",
      partes: ["muslo"],
      consejo: "Subí las piernas hasta que las tibias queden paralelas al piso. Con las rodillas dobladas está bien: es la versión más fácil.",
      peso: 20,
    },
  },
  analizar(cuadros, u = bote.UMBRALES) {
    const tramo = tramoSostenido(cuadros, enBote, { campo: "cadera", quieto: u.quieto });
    if (!tramo) return sinPostura();
    const enPostura = cuadros.slice(tramo.inicio, tramo.fin + 1).filter((c) => c.a && enBote(c.a));
    const medidas = {
      segundos: cuadros[tramo.fin].t - cuadros[tramo.inicio].t,
      tronco: percentil(valores(enPostura, "elevacionTronco"), 50),
      piernas: percentil(valores(enPostura, "elevacionPiernas"), 50),
    };
    const problemas = [];
    if (medidas.tronco < u.troncoMinimo) {
      problemas.push({ tipo: "atras", detalle: `El tronco quedó a ${medidas.tronco.toFixed(0)}° del piso (conviene más de ${u.troncoMinimo}°).` });
    }
    if (medidas.piernas < u.piernasMinimas) {
      problemas.push({ tipo: "piernasBajas", detalle: `Los muslos quedaron a ${medidas.piernas.toFixed(0)}° del piso.` });
    }
    return resultado(cuadros, tramo, problemas, medidas, bote.PROBLEMAS, avisoTiempo(medidas.segundos));
  },
};
