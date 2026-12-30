// Muñequito de palitos que hace el ejercicio mientras se analiza el video.
//
// Cada ejercicio tiene dos posturas (arriba y abajo) descritas con unos
// pocos números; la animación va y viene entre las dos. Los puntos apoyados
// (pies, manos en las flexiones) quedan fijos y las rodillas y los codos se
// calculan para que los huesos no cambien de largo.
//
// Dibujo en un viewBox de 120 × 100, con el piso en y = 96 y mirando a +x.

const PISO = 96;
const L = { tronco: 30, cuello: 11, cabeza: 6, brazo: 16, antebrazo: 15, muslo: 22, tibia: 22 };
const PERIODO = 2.4; // s por repetición

const rad = (g) => (g * Math.PI) / 180;
/** Punto a `largo` de `o`, en la dirección `g` grados (0 = +x, 90 = arriba). */
const polar = (o, largo, g) => [o[0] + largo * Math.cos(rad(g)), o[1] - largo * Math.sin(rad(g))];

/**
 * Articulación del medio entre `a` y `b` (rodilla, codo) con huesos de largo
 * l1 y l2. De las dos posibles, la que queda más hacia `hacia` ([x, y]).
 */
function articulacion(a, b, l1, l2, hacia) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  const base = [a[0] + ux * x, a[1] + uy * x];
  const c1 = [base[0] - uy * h, base[1] + ux * h];
  const c2 = [base[0] + uy * h, base[1] - ux * h];
  const hacia1 = (c1[0] - base[0]) * hacia[0] + (c1[1] - base[1]) * hacia[1];
  return hacia1 >= 0 ? c1 : c2;
}

/** Brazo recto desde el hombro en la dirección `g`. */
const brazoRecto = (hombro, g) => {
  const codo = polar(hombro, L.brazo, g);
  return [hombro, codo, polar(codo, L.antebrazo, g)];
};

/** Cabeza y tronco desde la cadera: [huesos, cabeza, hombro]. */
function torso(cadera, gTronco, gCuello) {
  const hombro = polar(cadera, L.tronco, gTronco);
  const cabeza = polar(hombro, L.cuello, gCuello);
  return { hombro, cabeza, hueso: [cadera, hombro, polar(hombro, L.cuello - L.cabeza, gCuello)] };
}

/** De pie: el tobillo fijo y la rodilla hacia adelante. */
function piernaDePie(cadera, tobillo, hacia = [1, 0]) {
  return [cadera, articulacion(cadera, tobillo, L.muslo, L.tibia, hacia), tobillo, [tobillo[0] + 8, PISO]];
}

// Cada ejercicio: { arriba, abajo, figura(p) } con p = postura interpolada.
// figura devuelve { lineas: [[puntos…]], cabeza: [x, y], discos?: [{x, y, r}] }.
// Opcionales: muebles (banco, barra: más claros que el cuerpo), caja (viewBox,
// si la figura no entra en el normal) y sinPiso.
const FIGURAS = {
  sentadilla: {
    arriba: { cx: 57, cy: 53, tronco: 5, brazo: -70 },
    abajo: { cx: 43, cy: 76, tronco: 38, brazo: 0 },
    figura: (p) => {
      const cadera = [p.cx, p.cy];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco * 0.4);
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, brazoRecto(t.hombro, p.brazo)],
        cabeza: t.cabeza,
      };
    },
  },
  pesoMuerto: {
    arriba: { cx: 57, cy: 53, tronco: 0 },
    abajo: { cx: 38, cy: 73, tronco: 60 },
    figura: (p) => {
      const cadera = [p.cx, p.cy];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco * 0.8);
      const brazo = brazoRecto(t.hombro, -90);
      const mano = brazo[2];
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, brazo, [[mano[0] - 2, mano[1]], [mano[0] + 2, mano[1]]]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 7 }],
      };
    },
  },
  flexiones: {
    // Cuerpo recto que gira sobre los pies; las manos quedan fijas en el piso.
    arriba: { cuerpo: 21.5, cuello: 18 },
    abajo: { cuerpo: 7, cuello: 7 },
    figura: (p) => {
      const tobillo = [14, PISO - 4];
      const rodilla = polar(tobillo, L.tibia, p.cuerpo);
      const cadera = polar(rodilla, L.muslo, p.cuerpo);
      const t = torso(cadera, p.cuerpo, p.cuello);
      const mano = [86, PISO - 1];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [-1, -0.3]);
      return {
        lineas: [[[tobillo[0] - 4, PISO], tobillo, rodilla, cadera], t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
      };
    },
  },
  estocadas: {
    arriba: { cy: 59, tronco: 3 },
    abajo: { cy: 77, tronco: 6 },
    figura: (p) => {
      const cadera = [52, p.cy];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco);
      const tobilloAtras = [33, PISO - 5];
      const rodillaAtras = articulacion(cadera, tobilloAtras, L.muslo, L.tibia, [0.3, 1]);
      return {
        lineas: [
          piernaDePie(cadera, [72, PISO - 3]),
          [cadera, rodillaAtras, tobilloAtras, [tobilloAtras[0] - 5, PISO]],
          t.hueso,
          brazoRecto(t.hombro, -95),
        ],
        cabeza: t.cabeza,
      };
    },
  },
  dominadas: {
    // Colgado de la barra (sin piso): las manos quedan fijas y sube el cuerpo.
    caja: "0 -6 120 106",
    sinPiso: true,
    arriba: { hy: 12, inc: 8 },
    abajo: { hy: 37, inc: 2 },
    figura: (p) => {
      const mano = [70, 6];
      const hombro = [57, p.hy];
      const codo = articulacion(hombro, mano, L.brazo, L.antebrazo, [1, 0.6]);
      // El tronco cuelga del hombro, apenas inclinado hacia atrás arriba (pecho a la barra).
      const cadera = polar(hombro, L.tronco, 270 - p.inc);
      // La cabeza apenas hacia atrás, para que el brazo no la tape.
      const t = torso(cadera, 90 - p.inc, 104);
      const rodilla = polar(cadera, L.muslo, 280);
      const tobillo = polar(rodilla, L.tibia, 190); // rodillas dobladas, pies atrás
      return {
        muebles: [[[38, 6], [100, 6]]],
        lineas: [[hombro, codo, mano], t.hueso, [cadera, rodilla, tobillo]],
        cabeza: t.cabeza,
      };
    },
  },
  pressBanca: {
    // Acostado en el banco: los hombros y la cadera quietos, la barra sube y baja.
    arriba: { manoY: 38 },
    abajo: { manoY: 58 },
    figura: (p) => {
      const banco = PISO - 24;
      const cadera = [36, banco - 5];
      const t = torso(cadera, 0, 0);
      const mano = [t.hombro[0] - 2, p.manoY];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [-1, 0.3]);
      const tobillo = [10, PISO - 3];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [-0.3, -1]);
      return {
        muebles: [[[24, banco], [92, banco]], [[30, banco], [30, PISO]], [[86, banco], [86, PISO]]],
        lineas: [[cadera, rodilla, tobillo, [tobillo[0] + 7, PISO]], t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 8 }],
      };
    },
  },
  pressMilitar: {
    // Parado: la barra sube de los hombros hasta arriba de la cabeza.
    caja: "0 -14 120 114",
    arriba: { brazo: -40, antebrazo: 82 },
    abajo: { brazo: 86, antebrazo: 90 },
    figura: (p) => {
      const cadera = [58, 57];
      const t = torso(cadera, 90, 90);
      const codo = polar(t.hombro, L.brazo, p.brazo);
      const mano = polar(codo, L.antebrazo, p.antebrazo);
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 6 }],
      };
    },
  },
  hipThrust: {
    // Los hombros en el banco y los pies en el piso: sube y baja la cadera con la barra.
    arriba: { cy: 63 },
    abajo: { cy: 85 },
    figura: (p) => {
      const banco = PISO - 28;
      const hombro = [30, banco - 3];
      const cadera = [56, p.cy];
      const tobillo = [86, PISO - 3];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [0.2, -1]);
      const cabeza = polar(hombro, L.cuello, 160);
      return {
        muebles: [[[4, banco], [32, banco]], [[10, banco], [10, PISO]]],
        lineas: [[hombro, cadera, rodilla, tobillo, [tobillo[0] + 7, PISO]]],
        cabeza,
        discos: [{ x: cadera[0], y: cadera[1] - 8, r: 7 }],
      };
    },
  },
  curl: {
    // Parado: el codo queda quieto al costado y el antebrazo sube con la mancuerna.
    arriba: { antebrazo: -78 },
    abajo: { antebrazo: 68 },
    figura: (p) => {
      const cadera = [58, 53];
      const t = torso(cadera, 90, 90);
      const codo = [t.hombro[0] - 1, t.hombro[1] + L.brazo];
      const mano = polar(codo, L.antebrazo, p.antebrazo);
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 4 }],
      };
    },
  },
  // Remo: la mano va de los brazos estirados (arriba) al abdomen (abajo).
  remoBarra: {
    arriba: { mx: 0, my: 31, tronco: 50 },
    abajo: { mx: -11, my: 15, tronco: 50 },
    figura: (p) => {
      const cadera = [44, 56];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco);
      const mano = [t.hombro[0] + p.mx, t.hombro[1] + p.my];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [-1, -0.6]);
      return {
        lineas: [piernaDePie(cadera, [58, PISO - 3]), t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 7 }],
      };
    },
  },
  remoPolea: {
    arriba: { mx: 30, my: 6, tronco: 80 },
    abajo: { mx: 9, my: 14, tronco: 94 },
    figura: (p) => {
      const asiento = PISO - 14;
      const cadera = [30, asiento - 3];
      const tobillo = [72, asiento - 4];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [0, -1]);
      const t = torso(cadera, p.tronco, p.tronco);
      const mano = [t.hombro[0] + p.mx, t.hombro[1] + p.my];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [-0.5, 1]);
      return {
        muebles: [[[14, asiento], [44, asiento]], [[29, asiento], [29, PISO]], [[78, asiento - 16], [78, PISO]], [mano, [104, PISO - 6]]],
        lineas: [[cadera, rodilla, tobillo, [tobillo[0] + 3, tobillo[1] - 7]], t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
      };
    },
  },
  remoMaquina: {
    arriba: { mx: 30, my: 2 },
    abajo: { mx: 6, my: 8 },
    figura: (p) => {
      const asiento = PISO - 22;
      const cadera = [30, asiento - 3];
      const rodilla = [52, asiento - 3];
      const tobillo = [52, PISO - 3];
      const t = torso(cadera, 82, 86);
      const mano = [t.hombro[0] + p.mx, t.hombro[1] + p.my];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [-0.4, 1]);
      return {
        muebles: [[[16, asiento], [42, asiento]], [[28, asiento], [28, PISO]], [[t.hombro[0] + 7, t.hombro[1] - 6], [t.hombro[0] + 7, t.hombro[1] + 16], [t.hombro[0] + 7, PISO]]],
        lineas: [[cadera, rodilla, tobillo, [tobillo[0] + 8, PISO]], t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
      };
    },
  },
  encogimiento: {
    // Acostado boca arriba: la cadera y los pies quedan en el piso.
    arriba: { tronco: 38, cuello: 30 },
    abajo: { tronco: 4, cuello: 8 },
    figura: (p) => {
      const cadera = [50, PISO - 4];
      const tobillo = [24, PISO - 3];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [0, -1]);
      const t = torso(cadera, p.tronco, p.tronco + p.cuello);
      return {
        lineas: [[cadera, rodilla, tobillo, [tobillo[0] - 8, PISO]], t.hueso, brazoRecto(t.hombro, 160 + p.tronco * 0.6)],
        cabeza: t.cabeza,
      };
    },
  },
  abdominalCompleto: {
    // Como el encogimiento, pero sube hasta quedar sentado; brazos cruzados.
    arriba: { tronco: 78, cuello: 15 },
    abajo: { tronco: 4, cuello: 6 },
    figura: (p) => {
      const cadera = [56, PISO - 4];
      const tobillo = [30, PISO - 3];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [0, -1]);
      const t = torso(cadera, p.tronco, p.tronco + p.cuello);
      // Brazos cruzados sobre el pecho: del hombro hacia la mitad del tronco.
      const codo = polar(t.hombro, L.brazo * 0.8, p.tronco + 150);
      return {
        lineas: [[cadera, rodilla, tobillo, [tobillo[0] - 8, PISO]], t.hueso, [t.hombro, codo, polar(codo, 9, p.tronco + 10)]],
        cabeza: t.cabeza,
      };
    },
  },
  elevacionPiernas: {
    // Acostado con la cabeza a la derecha: las piernas estiradas suben hasta la vertical.
    arriba: { piernas: 92 },
    abajo: { piernas: 174 },
    figura: (p) => {
      const cadera = [50, PISO - 4];
      const rodilla = polar(cadera, L.muslo, p.piernas);
      const tobillo = polar(rodilla, L.tibia, p.piernas);
      const t = torso(cadera, 0, 0);
      return {
        lineas: [[cadera, rodilla, tobillo, polar(tobillo, 7, p.piernas - 90)], t.hueso, brazoRecto(t.hombro, 182)],
        cabeza: t.cabeza,
      };
    },
  },
  crunchInverso: {
    // Rodillas dobladas a 90°: de los muslos verticales a las rodillas al pecho.
    arriba: { muslo: 88, cy: PISO - 4, tronco: 0 },
    abajo: { muslo: 38, cy: PISO - 9, tronco: -9 },
    figura: (p) => {
      const cadera = [46, p.cy];
      const rodilla = polar(cadera, L.muslo, p.muslo);
      const tobillo = polar(rodilla, L.tibia, p.muslo + 90);
      const t = torso(cadera, p.tronco, 0);
      return {
        lineas: [[cadera, rodilla, tobillo, polar(tobillo, 7, p.muslo + 180)], t.hueso, brazoRecto(t.hombro, 180)],
        cabeza: t.cabeza,
      };
    },
  },
  pararseSilla: {
    // Sentado en una silla con los brazos cruzados: se para del todo y se vuelve a sentar.
    abajo: { cx: 38, cy: PISO - 27, tronco: 22 },
    arriba: { cx: 57, cy: 53, tronco: 3 },
    figura: (p) => {
      const cadera = [p.cx, p.cy];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco * 0.5);
      const g = 90 - p.tronco;
      // Brazos cruzados sobre el pecho.
      const codo = polar(t.hombro, 11, g - 150);
      const mano = polar(codo, 13, g - 20);
      const asiento = PISO - 24;
      return {
        muebles: [[[22, asiento - 28], [24, asiento], [44, asiento]], [[25, asiento], [25, PISO]], [[42, asiento], [42, PISO]]],
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
      };
    },
  },
  talones: {
    // De pie, con las manos en el respaldo de una silla: sube a puntas de pie y baja despacio.
    arriba: { s: 0 },
    abajo: { s: 8 },
    figura: (p) => {
      const tobillo = [60, PISO - 3 - p.s];
      const cadera = [58, 53 - p.s];
      const t = torso(cadera, 90, 90);
      const mano = [74, PISO - 50];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [0, 1]);
      const asiento = PISO - 24;
      return {
        muebles: [[[74, asiento - 26], [74, asiento], [94, asiento]], [[75, asiento], [75, PISO]], [[92, asiento], [92, PISO]]],
        lineas: [[cadera, articulacion(cadera, tobillo, L.muslo, L.tibia, [1, 0]), tobillo, [68, PISO]], t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
      };
    },
  },
  sillaYoga: {
    // Postura de la silla: quieta, con los brazos arriba; sólo respira.
    arriba: { cy: 71.5, cuello: 52 },
    abajo: { cy: 72.5, cuello: 48 },
    figura: (p) => {
      const cadera = [44, p.cy];
      const tronco = 32;
      const t = torso(cadera, 90 - tronco, p.cuello);
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, brazoRecto(t.hombro, 90 - tronco + 24)],
        cabeza: t.cabeza,
      };
    },
  },
  perroBocaAbajo: {
    // Perro boca abajo: una V invertida, la cadera arriba; sólo respira.
    arriba: { piernas: 56 },
    abajo: { piernas: 54 },
    figura: (p) => {
      const tobillo = [34, PISO - 4];
      const rodilla = polar(tobillo, L.tibia, p.piernas);
      const cadera = polar(rodilla, L.muslo, p.piernas);
      // El tronco y los brazos en una línea, de la cadera a las manos en el piso.
      const largo = L.tronco + L.brazo + L.antebrazo;
      const g = -(Math.asin((PISO - 1 - cadera[1]) / largo) * 180) / Math.PI;
      const hombro = polar(cadera, L.tronco, g);
      return {
        lineas: [[[tobillo[0] + 7, PISO], tobillo, rodilla, cadera, hombro], brazoRecto(hombro, g)],
        cabeza: polar(hombro, L.cuello - 2, g - 22),
      };
    },
  },
  fondos: {
    // Fondos en paralelas: las manos fijas en las barras; baja y sube el cuerpo.
    caja: "0 -6 120 106",
    arriba: { hx: 60, hy: 13.2, inc: 4 },
    abajo: { hx: 57, hy: 33, inc: 22 },
    figura: (p) => {
      const barras = 44;
      const mano = [60, barras];
      const hombro = [p.hx, p.hy];
      const codo = articulacion(hombro, mano, L.brazo, L.antebrazo, [-1, 0]);
      const cadera = polar(hombro, L.tronco, -90 - p.inc);
      const rodilla = polar(cadera, L.muslo, -95 - p.inc * 0.5);
      const tobillo = polar(rodilla, L.tibia, 195);
      return {
        muebles: [[[48, barras], [74, barras]], [[72, barras], [72, PISO]]],
        lineas: [[hombro, cadera, rodilla, tobillo], [hombro, codo, mano], [hombro, polar(hombro, L.cuello - L.cabeza, 90 - p.inc)]],
        cabeza: polar(hombro, L.cuello, 90 - p.inc),
      };
    },
  },
  puenteGluteos: {
    // Acostado boca arriba, los hombros y los pies en el piso: sube y baja la cadera.
    arriba: { cy: 73 },
    abajo: { cy: PISO - 4 },
    figura: (p) => {
      const suelo = PISO - 3;
      const cadera = [52, p.cy];
      const hombro = [cadera[0] - Math.sqrt(Math.max(0, L.tronco ** 2 - (suelo - p.cy) ** 2)), suelo];
      const tobillo = [80, suelo];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [0.2, -1]);
      return {
        lineas: [[[hombro[0] + 18, PISO - 1], hombro, cadera, rodilla, tobillo, [tobillo[0] + 7, PISO]], [hombro, [hombro[0] - (L.cuello - L.cabeza), suelo - 1]]],
        cabeza: [hombro[0] - L.cuello, PISO - L.cabeza],
      };
    },
  },
  marcha: {
    // Marcha en el lugar: sube una rodilla y después la otra, con los brazos acompañando.
    arriba: { f: 0 },
    abajo: { f: 1 },
    figura: (p) => {
      const a = Math.max(0, Math.sin(2 * Math.PI * p.f)), b = Math.max(0, -Math.sin(2 * Math.PI * p.f));
      const cadera = [58, 51];
      const t = torso(cadera, 90, 90);
      const pierna = (e) => {
        if (e < 0.05) return piernaDePie(cadera, [59, PISO - 3]);
        const rodilla = polar(cadera, L.muslo, -90 + e * 80);
        const tobillo = polar(rodilla, L.tibia, -95);
        return [cadera, rodilla, tobillo, [tobillo[0] + 7, tobillo[1] + 2]];
      };
      return {
        lineas: [pierna(a), pierna(b), t.hueso, brazoRecto(t.hombro, -90 + (b - a) * 35), brazoRecto(t.hombro, -90 + (a - b) * 35)],
        cabeza: t.cabeza,
      };
    },
  },
  guerrero: {
    // Guerrero I: la rodilla de adelante doblada, la pierna de atrás estirada y los brazos arriba; sólo respira.
    arriba: { cy: 70.5, brazos: 52 },
    abajo: { cy: 71.5, brazos: 48 },
    figura: (p) => {
      const cadera = [56, p.cy];
      const t = torso(cadera, 90, 90);
      const delante = [78, PISO - 3];
      const atras = [20, PISO - 3];
      return {
        lineas: [
          [cadera, articulacion(cadera, delante, L.muslo, L.tibia, [1, -0.3]), delante, [delante[0] + 8, PISO]],
          [cadera, articulacion(cadera, atras, L.muslo, L.tibia, [0, -1]), atras, [atras[0] + 5, PISO]],
          t.hueso,
          brazoRecto(t.hombro, p.brazos),
        ],
        cabeza: t.cabeza,
      };
    },
  },
  cobra: {
    // Cobra: boca abajo, la cadera apoyada y el pecho arriba con los codos doblados; sólo respira.
    arriba: { tronco: 33 },
    abajo: { tronco: 30 },
    figura: (p) => {
      const tobillo = [12, PISO - 2];
      const rodilla = [34, PISO - 3];
      const cadera = [56, PISO - 4];
      const hombro = polar(cadera, L.tronco, p.tronco);
      const mano = [hombro[0] + 2, PISO - 1];
      const codo = articulacion(hombro, mano, L.brazo, L.antebrazo, [-1, 0]);
      const g = p.tronco + 40;
      return {
        lineas: [[[tobillo[0] - 6, PISO], tobillo, rodilla, cadera, hombro, polar(hombro, L.cuello - L.cabeza, g)], [hombro, codo, mano]],
        cabeza: polar(hombro, L.cuello, g),
      };
    },
  },
  plancha: {
    // Quieta, apoyada en los antebrazos; sólo respira (la cabeza apenas se mueve).
    arriba: { cuerpo: 10.1, cuello: 9 },
    abajo: { cuerpo: 10.3, cuello: 6 },
    figura: (p) => {
      const tobillo = [14, PISO - 4];
      const rodilla = polar(tobillo, L.tibia, p.cuerpo);
      const cadera = polar(rodilla, L.muslo, p.cuerpo);
      const t = torso(cadera, p.cuerpo, p.cuello);
      const codo = [t.hombro[0], PISO - 1];
      return {
        lineas: [[[tobillo[0] - 4, PISO], tobillo, rodilla, cadera], t.hueso, [t.hombro, codo, [codo[0] + L.antebrazo, PISO - 1]]],
        cabeza: t.cabeza,
      };
    },
  },
  sentadillaGoblet: {
    // Como la sentadilla, con la pesa pegada al pecho y el tronco más derecho.
    arriba: { cx: 57, cy: 53, tronco: 4 },
    abajo: { cx: 45, cy: 77, tronco: 28 },
    figura: (p) => {
      const cadera = [p.cx, p.cy];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco * 0.4);
      // Codos abajo y adelante del pecho, la pesa debajo del mentón.
      const codo = polar(t.hombro, 13, -55 - p.tronco);
      const mano = polar(codo, 10, 95 - p.tronco);
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0] + 1, y: mano[1], r: 4 }],
      };
    },
  },
  pesoMuertoRumano: {
    // Bisagra de cadera: la cadera va hacia atrás, las rodillas apenas se doblan y la barra baja pegada.
    arriba: { cx: 57, cy: 53, tronco: 0 },
    abajo: { cx: 43, cy: 58, tronco: 68 },
    figura: (p) => {
      const cadera = [p.cx, p.cy];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco * 0.8);
      const brazo = brazoRecto(t.hombro, -90);
      const mano = brazo[2];
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, brazo, [[mano[0] - 2, mano[1]], [mano[0] + 2, mano[1]]]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 7 }],
      };
    },
  },
  bulgara: {
    // Estocada con el empeine de atrás arriba de un banco: baja y sube la cadera.
    arriba: { cy: 57, tronco: 6 },
    abajo: { cy: 73, tronco: 14 },
    figura: (p) => {
      const banco = PISO - 22;
      const cadera = [52, p.cy];
      const t = torso(cadera, 90 - p.tronco, 90 - p.tronco);
      const tobilloAtras = [30, banco - 3];
      const rodillaAtras = articulacion(cadera, tobilloAtras, L.muslo, L.tibia, [0.3, 1]);
      return {
        muebles: [[[14, banco], [38, banco]], [[16, banco], [16, PISO]], [[36, banco], [36, PISO]]],
        lineas: [
          piernaDePie(cadera, [74, PISO - 3]),
          [cadera, rodillaAtras, tobilloAtras, [tobilloAtras[0] - 6, banco - 1]],
          t.hueso,
          brazoRecto(t.hombro, -95),
        ],
        cabeza: t.cabeza,
      };
    },
  },
  fondosBanco: {
    // Las manos en el borde de un banco detrás, las piernas adelante: baja doblando los codos.
    arriba: { hx: 41, hy: 42 },
    abajo: { hx: 45, hy: 57 },
    figura: (p) => {
      const banco = PISO - 24;
      const mano = [38, banco];
      const hombro = [p.hx, p.hy];
      const codo = articulacion(hombro, mano, L.brazo, L.antebrazo, [-1, 0]);
      const cadera = polar(hombro, L.tronco, -88);
      const tobillo = [82, PISO - 3];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [0, -1]);
      return {
        muebles: [[[18, banco], [40, banco]], [[20, banco], [20, PISO]], [[38, banco], [38, PISO]]],
        lineas: [
          [hombro, cadera, rodilla, tobillo, [tobillo[0] + 3, PISO - 9]],
          [hombro, codo, mano],
          [hombro, polar(hombro, L.cuello - L.cabeza, 92)],
        ],
        cabeza: polar(hombro, L.cuello, 92),
      };
    },
  },
  extensionRodilla: {
    // Sentado en una silla: estira una pierna hacia adelante y la baja despacio.
    abajo: { g: -88 },
    arriba: { g: -6 },
    figura: (p) => {
      const asiento = PISO - 24;
      const cadera = [38, PISO - 27];
      const t = torso(cadera, 87, 88);
      const rodilla = polar(cadera, L.muslo, -2);
      const tobillo = polar(rodilla, L.tibia, p.g);
      return {
        muebles: [[[22, asiento - 28], [24, asiento], [44, asiento]], [[25, asiento], [25, PISO]], [[42, asiento], [42, PISO]]],
        lineas: [
          [cadera, rodilla, [rodilla[0], PISO - 3], [rodilla[0] + 8, PISO]],
          [cadera, rodilla, tobillo, polar(tobillo, 7, p.g + 90)],
          t.hueso,
          [t.hombro, [t.hombro[0] - 1, t.hombro[1] + L.brazo], [cadera[0] - 2, asiento - 1]],
        ],
        cabeza: t.cabeza,
      };
    },
  },
  flexionRodilla: {
    // De pie con las manos en el respaldo: lleva el talón hacia la cola, con el muslo quieto.
    arriba: { g: 270 },
    abajo: { g: 168 },
    figura: (p) => {
      const cadera = [58, 50];
      const t = torso(cadera, 90, 90);
      const mano = [74, PISO - 50];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [0, 1]);
      const rodilla = polar(cadera, L.muslo, -88);
      const tobillo = polar(rodilla, L.tibia, p.g);
      const asiento = PISO - 24;
      return {
        muebles: [[[74, asiento - 26], [74, asiento], [94, asiento]], [[75, asiento], [75, PISO]], [[92, asiento], [92, PISO]]],
        lineas: [
          piernaDePie(cadera, [59, PISO - 3]),
          [cadera, rodilla, tobillo, polar(tobillo, 7, p.g + 90)],
          t.hueso,
          [t.hombro, codo, mano],
        ],
        cabeza: t.cabeza,
      };
    },
  },
  nino: {
    // De rodillas, sentado sobre los talones, con el pecho sobre los muslos y la frente abajo. Respira.
    arriba: { muslo: 136, tronco: -9 },
    abajo: { muslo: 146, tronco: -14 },
    figura: (p) => {
      const suelo = PISO - 3;
      const rodilla = [66, suelo];
      const tobillo = [44, suelo];
      const cadera = polar(rodilla, L.muslo, p.muslo);
      const hombro = polar(cadera, L.tronco, p.tronco);
      const cabeza = [hombro[0] + 8, PISO - L.cabeza];
      return {
        lineas: [
          [[tobillo[0] - 6, PISO - 1], tobillo, rodilla, cadera, hombro],
          [hombro, [hombro[0] + 3, PISO - L.cabeza - 2]],
          [hombro, [hombro[0] + 16, PISO - 2], [hombro[0] + 30, PISO - 1]],
        ],
        cabeza,
      };
    },
  },
  puenteYoga: {
    // Puente sostenido: la cadera arriba, apenas sube y baja con la respiración.
    arriba: { cy: 71 },
    abajo: { cy: 74 },
    figura: (p) => {
      const suelo = PISO - 3;
      const cadera = [52, p.cy];
      const hombro = [cadera[0] - Math.sqrt(Math.max(0, L.tronco ** 2 - (suelo - p.cy) ** 2)), suelo];
      const tobillo = [78, suelo];
      const rodilla = articulacion(cadera, tobillo, L.muslo, L.tibia, [0.2, -1]);
      return {
        lineas: [
          [[hombro[0] + 24, PISO - 1], hombro, cadera, rodilla, tobillo, [tobillo[0] + 7, PISO]],
          [hombro, [hombro[0] - (L.cuello - L.cabeza), suelo - 1]],
        ],
        cabeza: [hombro[0] - L.cuello, PISO - L.cabeza],
      };
    },
  },
};

// 1.39: variantes que se mueven igual que otro ejercicio.
FIGURAS.curlMartillo = FIGURAS.curl;
FIGURAS.dominadasSupinas = FIGURAS.dominadas;
FIGURAS.zancadaAtras = FIGURAS.estocadas;
// Plancha alta: la postura de arriba de las flexiones, quieta; sólo respira.
FIGURAS.planchaAlta = { ...FIGURAS.flexiones, arriba: { cuerpo: 21.5, cuello: 18 }, abajo: { cuerpo: 21, cuello: 15 } };

Object.assign(FIGURAS, {
  flexionesRodillas: {
    // Las rodillas apoyadas: el cuerpo gira sobre ellas y las manos quedan fijas.
    arriba: { cuerpo: 30, cuello: 26 },
    abajo: { cuerpo: 12, cuello: 12 },
    figura: (p) => {
      const rodilla = [34, PISO - 3];
      const tobillo = polar(rodilla, L.tibia, 168);
      const cadera = polar(rodilla, L.muslo, p.cuerpo);
      const t = torso(cadera, p.cuerpo, p.cuello);
      const mano = [80, PISO - 1];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [-1, -0.3]);
      return {
        lineas: [[tobillo, rodilla, cadera], t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
      };
    },
  },
  flexionesInclinadas: {
    // Las manos en el borde de un banco: el cuerpo recto gira sobre los pies.
    arriba: { cuerpo: 36, cuello: 34 },
    abajo: { cuerpo: 28, cuello: 26 },
    figura: (p) => {
      const banco = PISO - 22;
      const tobillo = [20, PISO - 4];
      const rodilla = polar(tobillo, L.tibia, p.cuerpo);
      const cadera = polar(rodilla, L.muslo, p.cuerpo);
      const t = torso(cadera, p.cuerpo, p.cuello);
      const mano = [84, banco];
      const codo = articulacion(t.hombro, mano, L.brazo, L.antebrazo, [-1, -0.3]);
      return {
        muebles: [[[78, banco], [100, banco]], [[80, banco], [80, PISO]], [[98, banco], [98, PISO]]],
        lineas: [[[tobillo[0] - 4, PISO], tobillo, rodilla, cadera], t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
      };
    },
  },
  tricepsCabeza: {
    // De pie, el brazo hacia el techo y quieto: el antebrazo baja detrás de la cabeza con la pesa.
    caja: "0 -14 120 114",
    arriba: { antebrazo: 95 },
    abajo: { antebrazo: 205 },
    figura: (p) => {
      const cadera = [58, 53];
      const t = torso(cadera, 90, 90);
      const codo = polar(t.hombro, L.brazo, 97);
      const mano = polar(codo, L.antebrazo, p.antebrazo);
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 4 }],
      };
    },
  },
  brazosArriba: {
    // De pie: los brazos estirados suben por adelante hasta cerca de las orejas y bajan.
    // (Empieza con los brazos abajo, por eso "arriba" es la postura de los brazos bajos.)
    arriba: { brazo: -84 },
    abajo: { brazo: 94 },
    figura: (p) => {
      const cadera = [58, 53];
      const t = torso(cadera, 90, 90);
      return {
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, brazoRecto(t.hombro, p.brazo)],
        cabeza: t.cabeza,
      };
    },
  },
  curlSentado: {
    // Sentado en una silla: el codo quieto al costado y el antebrazo sube.
    arriba: { antebrazo: -78 },
    abajo: { antebrazo: 68 },
    figura: (p) => {
      const cadera = [38, PISO - 27];
      const t = torso(cadera, 90, 90);
      const codo = [t.hombro[0] - 1, t.hombro[1] + L.brazo];
      const mano = polar(codo, L.antebrazo, p.antebrazo);
      const asiento = PISO - 24;
      return {
        muebles: [[[22, asiento - 28], [24, asiento], [44, asiento]], [[25, asiento], [25, PISO]], [[42, asiento], [42, PISO]]],
        lineas: [piernaDePie(cadera, [60, PISO - 3]), t.hueso, [t.hombro, codo, mano]],
        cabeza: t.cabeza,
        discos: [{ x: mano[0], y: mano[1], r: 3 }],
      };
    },
  },
  pinza: {
    // Sentado con las piernas estiradas: el tronco bajado hacia las piernas. Respira.
    arriba: { tronco: 38 },
    abajo: { tronco: 32 },
    figura: (p) => {
      const cadera = [40, PISO - 4];
      const rodilla = [62, PISO - 3];
      const tobillo = [84, PISO - 3];
      const hombro = polar(cadera, L.tronco, p.tronco);
      const mano = [76, PISO - 5];
      const codo = articulacion(hombro, mano, L.brazo, L.antebrazo, [0, 1]);
      const g = p.tronco - 12;
      return {
        lineas: [[cadera, rodilla, tobillo, [tobillo[0] + 3, PISO - 10]], [cadera, hombro, polar(hombro, L.cuello - L.cabeza, g)], [hombro, codo, mano]],
        cabeza: polar(hombro, L.cuello, g),
      };
    },
  },
  bote: {
    // Sentado en equilibrio: el tronco hacia atrás, las tibias paralelas al piso y los brazos adelante.
    arriba: { tronco: 115, muslo: 50 },
    abajo: { tronco: 118, muslo: 47 },
    figura: (p) => {
      const cadera = [50, PISO - 4];
      const rodilla = polar(cadera, L.muslo, p.muslo);
      const tobillo = polar(rodilla, L.tibia, 4);
      const hombro = polar(cadera, L.tronco, p.tronco);
      const g = p.tronco - 12;
      return {
        lineas: [[[tobillo[0] + 5, tobillo[1] - 5], tobillo, rodilla, cadera, hombro, polar(hombro, L.cuello - L.cabeza, g)], brazoRecto(hombro, 4)],
        cabeza: polar(hombro, L.cuello, g),
      };
    },
  },
});

// La animación arranca en la primera postura: de pie (o arriba) en casi
// todos; el encogimiento, el abdominal completo y la elevación de piernas
// empiezan acostados (y el puente), y pararse de la silla empieza sentado.
const ORDEN = { pararseSilla: ["abajo", "arriba"], extensionRodilla: ["abajo", "arriba"], puenteGluteos: ["abajo", "arriba"], dominadas: ["abajo", "arriba"], dominadasSupinas: ["abajo", "arriba"], hipThrust: ["abajo", "arriba"], encogimiento: ["abajo", "arriba"], abdominalCompleto: ["abajo", "arriba"], elevacionPiernas: ["abajo", "arriba"] };

function interpolar(a, b, f) {
  const r = {};
  for (const k of Object.keys(a)) r[k] = a[k] + (b[k] - a[k]) * f;
  return r;
}

const SVG = "http://www.w3.org/2000/svg";

/**
 * Empieza la animación de `idEjercicio` en `svg`. Devuelve una función para
 * pararla. Con "reducir movimiento" deja el muñequito quieto en la postura de abajo.
 */
export function animar(svg, idEjercicio) {
  const def = FIGURAS[idEjercicio] ?? FIGURAS.sentadilla;
  const [desde, hasta] = (ORDEN[idEjercicio] ?? ["arriba", "abajo"]).map((k) => def[k]);
  svg.setAttribute("viewBox", def.caja ?? "0 0 120 100");
  svg.innerHTML = `${def.sinPiso ? "" : `<path class="piso" d="M4 ${PISO + 1}h112"/>`}<g class="figura"></g>`;
  const grupo = svg.querySelector(".figura");

  const dibujar = (f) => {
    const { lineas, cabeza, discos = [], muebles = [] } = def.figura(interpolar(desde, hasta, f));
    const linea = (puntos, clase) => {
      const e = document.createElementNS(SVG, "polyline");
      e.setAttribute("points", puntos.map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" "));
      if (clase) e.setAttribute("class", clase);
      return e;
    };
    grupo.replaceChildren(
      ...muebles.map((puntos) => linea(puntos, "mueble")),
      ...lineas.map((puntos) => linea(puntos)),
      ...[{ x: cabeza[0], y: cabeza[1], r: L.cabeza, clase: "cabeza" }, ...discos.map((d) => ({ ...d, clase: "disco" }))].map((c) => {
        const e = document.createElementNS(SVG, "circle");
        e.setAttribute("cx", c.x.toFixed(1));
        e.setAttribute("cy", c.y.toFixed(1));
        e.setAttribute("r", c.r);
        e.setAttribute("class", c.clase);
        return e;
      }),
    );
  };

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dibujar(1);
    return () => {};
  }
  let pedido = 0;
  const inicio = performance.now();
  const cuadro = (ahora) => {
    // Va y viene con suavidad: 0 → 1 → 0 en cada período.
    const f = (1 - Math.cos((2 * Math.PI * (ahora - inicio)) / 1000 / PERIODO)) / 2;
    dibujar(f);
    pedido = requestAnimationFrame(cuadro);
  };
  pedido = requestAnimationFrame(cuadro);
  return () => cancelAnimationFrame(pedido);
}
