// Los once ejercicios de la 1.39, con esqueletos sintéticos de perfil:
// los tres análisis nuevos (tríceps por encima de la cabeza, subir los
// brazos al frente, pinza y bote), las variantes de flexiones y estocadas, y
// que todos estén en el catálogo, el plan y las animaciones.

import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos } from "../js/geometria.js";
import { analizarTriceps } from "../js/triceps.js";
import { brazosArriba } from "../js/movilidad.js";
import { pinza, bote } from "../js/yoga.js";
import * as flexiones from "../js/flexiones.js";
import { EJERCICIOS, DISCIPLINAS } from "../js/ejercicios.js";
import { CUIDADOS, permitido } from "../js/plan.js";
import { PROFUNDIDAD } from "../js/profundidad.js";
import { readFileSync } from "node:fs";

const tipos = (r) => r.repeticiones.map((rep) => rep.problemas.map((p) => p.tipo));
const rad = (g) => (g * Math.PI) / 180;
const dir = (g) => ({ x: Math.cos(rad(g)), y: -Math.sin(rad(g)) }); // 0 = +x, 90 = arriba
const mas = (p, v, l) => ({ x: p.x + v.x * l, y: p.y + v.y * l });

function cuerpo(puntos, miraDerecha = true) {
  const p = {};
  for (const [n, q] of Object.entries(puntos)) p[n] = { x: miraDerecha ? q.x : 1000 - q.x, y: q.y, v: q.v ?? 0.9 };
  return p;
}
function serie(construir, claves, fps = 15) {
  const posturas = [];
  let anterior = claves[0][0];
  for (const [postura, segundos] of claves) {
    const n = Math.round(segundos * fps);
    for (let i = 1; i <= n; i++) {
      const r = {};
      for (const k of Object.keys(postura)) r[k] = (anterior[k] ?? postura[k]) + (postura[k] - (anterior[k] ?? postura[k])) * (i / n);
      posturas.push(r);
    }
    anterior = postura;
  }
  return posturas.map((postura, i) => ({ t: i / fps, a: angulos(construir(postura), "der") }));
}
const quieto = (construir, postura, segundos = 20, fps = 15) =>
  Array.from({ length: segundos * fps }, (_, i) => ({ t: i / fps, a: angulos(construir(postura), "der") }));
const reps = (arriba, abajo, n = 4, { ida = 1, vuelta = 1, pausa = 0.4 } = {}) => {
  const claves = [[arriba, 1]];
  for (let i = 0; i < n; i++) claves.push([abajo, ida], [abajo, 0.3], [arriba, vuelta], [arriba, pausa]);
  return claves;
};

/** De pie, de perfil. elev: el brazo desde abajo (0) hacia adelante (90) y arriba (180); flex: el codo; atras: el tronco hacia atrás. */
function dePie({ elev = 0, flex = 0, atras = 0, miraDerecha = true } = {}) {
  const tobillo = { x: 500, y: 1000 };
  const rodilla = mas(tobillo, dir(90), 220);
  const cadera = mas(rodilla, dir(90), 230);
  const hombro = mas(cadera, dir(90 + atras), 280);
  const codo = mas(hombro, dir(-90 + elev + atras), 150);
  const muneca = mas(codo, dir(-90 + elev + atras + flex), 140);
  return cuerpo({
    hombro_der: hombro, codo_der: codo, muneca_der: muneca, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo,
    talon_der: { x: tobillo.x - 20, y: tobillo.y + 20 }, punta_der: { x: tobillo.x + 60, y: tobillo.y + 20 },
  }, miraDerecha);
}

// ─── Catálogo, plan y animaciones ───

const NUEVOS = {
  gym: ["curlMartillo", "tricepsCabeza", "zancadaAtras"],
  calistenia: ["flexionesRodillas", "flexionesInclinadas", "dominadasSupinas"],
  movilidad: ["curlSentado", "brazosArriba"],
  yoga: ["planchaAlta", "pinza", "bote"],
};

test("1.39: los once están en el catálogo, en su disciplina y con animación propia", () => {
  const animacion = readFileSync(new URL("../js/animacion.js", import.meta.url), "utf8");
  for (const [d, ids] of Object.entries(NUEVOS)) {
    for (const id of ids) {
      const e = EJERCICIOS[id];
      assert.ok(e, id);
      assert.ok(DISCIPLINAS[d].ejercicios.includes(id), `${id} en ${d}`);
      assert.equal(e.disciplina, d);
      assert.equal(e.pasos.length, 5, id);
      assert.equal(typeof e.analizar, "function", id);
      assert.match(animacion, new RegExp(`(FIGURAS\\.${id} =|\\n  ${id}: \\{)`), `animación de ${id}`);
    }
  }
  for (const id of ["planchaAlta", "pinza", "bote"]) assert.ok(EJERCICIOS[id].isometrico, id);
});

test("1.39: cuidados, equipo y barra de profundidad", () => {
  const evita = (id) => CUIDADOS.find((c) => c.id === id).evita;
  assert.ok(evita("rodilla").includes("zancadaAtras"));
  assert.ok(evita("espalda").includes("bote"));
  for (const id of ["tricepsCabeza", "dominadasSupinas", "planchaAlta"]) assert.ok(evita("hombro").includes(id), id);
  // Las flexiones fáciles y los de movilidad se quedan con cuidado de hombro: son la forma de empezar.
  assert.ok(!evita("hombro").includes("flexionesInclinadas") && !evita("hombro").includes("brazosArriba"));
  const sinNada = { cuidados: [], equipo: [] };
  assert.equal(permitido("curlMartillo", sinNada), false);
  assert.equal(permitido("curlMartillo", { cuidados: [], equipo: ["mancuernas"] }), true);
  assert.equal(permitido("dominadasSupinas", { cuidados: [], equipo: ["barra"] }), false);
  assert.equal(permitido("dominadasSupinas", { cuidados: [], equipo: ["dominadas"] }), true);
  for (const id of ["curlSentado", "flexionesRodillas", "zancadaAtras", "pinza"]) assert.equal(permitido(id, sinNada), true, id);
  for (const id of ["flexionesRodillas", "flexionesInclinadas", "zancadaAtras"]) assert.ok(PROFUNDIDAD[id], id);
});

// ─── Tríceps por encima de la cabeza ───

const TRICEPS_ARRIBA = { elev: 178, flex: 5 };
const TRICEPS_ABAJO = { elev: 178, flex: 120 };

test("tríceps por encima de la cabeza: bien hecho no tiene errores, mirando a cada lado", () => {
  for (const miraDerecha of [true, false]) {
    const r = analizarTriceps(serie((p) => dePie({ ...p, miraDerecha }), reps(TRICEPS_ARRIBA, TRICEPS_ABAJO, 4, { ida: 1.5 })));
    assert.equal(r.repeticiones.length, 4);
    assert.deepEqual(tipos(r), [[], [], [], []]);
    assert.deepEqual(r.avisos, []);
  }
});

test("tríceps por encima de la cabeza: detecta cada error", () => {
  const uno = (arriba, abajo, o = { ida: 1.5 }) => tipos(analizarTriceps(serie(dePie, reps(arriba, abajo, 2, o))))[0];
  assert.deepEqual(uno(TRICEPS_ARRIBA, { ...TRICEPS_ABAJO, flex: 80 }), ["recorrido"]);
  assert.deepEqual(uno(TRICEPS_ARRIBA, { ...TRICEPS_ABAJO, elev: 140 }), ["codoSeMueve"]);
  assert.deepEqual(uno({ ...TRICEPS_ARRIBA, atras: 20 }, { ...TRICEPS_ABAJO, atras: 20 }), ["arqueo"]);
  assert.deepEqual(uno({ ...TRICEPS_ARRIBA, flex: 40 }, TRICEPS_ABAJO), ["sinExtender"]);
  assert.deepEqual(uno(TRICEPS_ARRIBA, TRICEPS_ABAJO, { ida: 0.4 }), ["bajada"]);
});

test("tríceps por encima de la cabeza: si las manos nunca suben, avisa", () => {
  const r = analizarTriceps(serie(dePie, reps({ elev: 0, flex: 5 }, { elev: 0, flex: 120 }, 2)));
  assert.ok(r.avisos.some((a) => a.includes("por encima de la cabeza")));
});

// ─── Subir los brazos al frente ───

test("brazos al frente: bien hecho no tiene errores, mirando a cada lado", () => {
  for (const miraDerecha of [true, false]) {
    const r = brazosArriba.analizar(serie((p) => dePie({ ...p, miraDerecha }), reps({ elev: 0 }, { elev: 170 }, 4, { ida: 2, vuelta: 2.5 })));
    assert.equal(r.repeticiones.length, 4);
    assert.deepEqual(tipos(r), [[], [], [], []]);
  }
  // Pasar un poco de la vertical sigue contando hacia arriba.
  const pasado = brazosArriba.analizar(serie(dePie, reps({ elev: 0 }, { elev: 195 }, 2, { ida: 2, vuelta: 2.5 })));
  assert.deepEqual(tipos(pasado), [[], []]);
});

test("brazos al frente: detecta cada error", () => {
  const uno = (abajo, o = { ida: 2, vuelta: 2.5 }) => tipos(brazosArriba.analizar(serie(dePie, reps({ elev: 0 }, abajo, 2, o))))[0];
  assert.deepEqual(uno({ elev: 110 }), ["poco"]);
  assert.deepEqual(uno({ elev: 170, flex: 60 }), ["codos"]);
  assert.deepEqual(uno({ elev: 170, atras: 20 }), ["atras"]);
  assert.deepEqual(uno({ elev: 170 }, { ida: 2, vuelta: 0.6 }), ["deGolpe"]);
});

// ─── Pinza y bote ───

/** Sentado en el piso con las piernas adelante; tronco: el tronco respecto del piso (90 = derecho, menos = más bajado); rod: flexión de rodilla. */
function sentadoPiso({ tronco = 90, rod = 5, miraDerecha = true } = {}) {
  const cadera = { x: 400, y: 900 };
  const rodilla = mas(cadera, dir(rod / 2), 230);
  const tobillo = mas(rodilla, dir(-rod / 2), 220);
  const hombro = mas(cadera, dir(tronco), 280);
  return cuerpo({
    hombro_der: hombro, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo,
    talon_der: { x: tobillo.x + 10, y: tobillo.y + 15 }, punta_der: { x: tobillo.x + 20, y: tobillo.y - 50 },
  }, miraDerecha);
}

test("pinza: el tronco bajado hacia las piernas no tiene errores y cuenta el tiempo", () => {
  for (const miraDerecha of [true, false]) {
    const r = pinza.analizar(quieto((p) => sentadoPiso({ ...p, miraDerecha }), { tronco: 35, rod: 10 }, 40));
    assert.equal(r.repeticiones.length, 1);
    assert.deepEqual(tipos(r), [[]]);
    assert.ok(r.repeticiones[0].medidas.segundos > 35);
  }
});

test("pinza: detecta el tronco derecho y las rodillas muy dobladas", () => {
  assert.deepEqual(tipos(pinza.analizar(quieto(sentadoPiso, { tronco: 80, rod: 10 }, 30)))[0], ["derecho"]);
  assert.deepEqual(tipos(pinza.analizar(quieto(sentadoPiso, { tronco: 35, rod: 60 }, 30)))[0], ["rodillas"]);
  // De pie no es una pinza.
  assert.equal(pinza.analizar(quieto(dePie, {}, 10)).repeticiones.length, 0);
});

/** Bote: tronco y muslo respecto del piso (el tronco hacia atrás, el muslo hacia adelante); tibia paralela al piso. */
function enBote({ tronco = 65, muslo = 50, miraDerecha = true } = {}) {
  const cadera = { x: 450, y: 900 };
  const hombro = mas(cadera, dir(180 - tronco), 280);
  const rodilla = mas(cadera, dir(muslo), 230);
  const tobillo = mas(rodilla, dir(2), 220);
  return cuerpo({
    hombro_der: hombro, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo,
    talon_der: { x: tobillo.x - 5, y: tobillo.y + 15 }, punta_der: { x: tobillo.x + 40, y: tobillo.y - 30 },
  }, miraDerecha);
}

test("bote: bien hecho no tiene errores, mirando a cada lado", () => {
  for (const miraDerecha of [true, false]) {
    const r = bote.analizar(quieto((p) => enBote({ ...p, miraDerecha }), { tronco: 60, muslo: 50 }, 25));
    assert.equal(r.repeticiones.length, 1);
    assert.deepEqual(tipos(r), [[]]);
  }
});

test("bote: detecta el tronco muy atrás y las piernas bajas", () => {
  assert.deepEqual(tipos(bote.analizar(quieto(enBote, { tronco: 32, muslo: 55 }, 25)))[0], ["atras"]);
  assert.deepEqual(tipos(bote.analizar(quieto(enBote, { tronco: 60, muslo: 20 }, 25)))[0], ["piernasBajas"]);
  // Sentado con las piernas en el piso no es un bote.
  assert.equal(bote.analizar(quieto(sentadoPiso, { tronco: 80 }, 10)).repeticiones.length, 0);
});

// ─── Flexiones con rodillas e inclinadas ───

test("flexiones con rodillas: miden la línea hasta la rodilla, no hasta el tobillo", () => {
  // Con las rodillas apoyadas la línea hombro-tobillo se quiebra a propósito:
  // las flexiones comunes verían la cadera caída, la variante no.
  const cuadros = quieto(flexionRodillasReal, { c: 25 }, 2);
  const a = cuadros[0].a;
  assert.ok(Math.abs(a.caderaHombroRodilla) < 0.03, `caderaHombroRodilla ${a.caderaHombroRodilla}`);
  assert.equal(flexiones.rodillas.UMBRALES.linea, "caderaHombroRodilla");
  assert.equal(flexiones.UMBRALES.linea, "lineaCadera");
  assert.equal(EJERCICIOS.flexionesRodillas.problemas.caderaCaida.consejo.includes("rodillas"), true);
  assert.match(EJERCICIOS.flexionesInclinadas.problemas.profundidad.consejo, /banco|apoyo/);
});

/** El punto del medio entre a y b con huesos l1 y l2, del lado de `hacia`. */
function articulacion(a, b, l1, l2, hacia) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  const base = { x: a.x + ux * x, y: a.y + uy * x };
  const c1 = { x: base.x - uy * h, y: base.y + ux * h }, c2 = { x: base.x + uy * h, y: base.y - ux * h };
  return (c1.x - base.x) * hacia.x + (c1.y - base.y) * hacia.y >= 0 ? c1 : c2;
}

/** Flexión con las rodillas apoyadas: el cuerpo gira sobre la rodilla y la mano queda fija en el piso. */
function flexionRodillasReal({ c = 30, cad = 0, miraDerecha = true } = {}) {
  const rodilla = { x: 300, y: 900 };
  const tobillo = mas(rodilla, dir(170), 220);
  const hombro = mas(rodilla, dir(c), 510);
  const cadera = mas(mas(rodilla, dir(c), 230), dir(-90), cad);
  const arriba = mas(rodilla, dir(30), 510);
  const muneca = { x: arriba.x + Math.sqrt(289 ** 2 - (900 - arriba.y) ** 2), y: 900 };
  const codo = articulacion(hombro, muneca, 150, 140, { x: -1, y: -0.3 });
  return cuerpo({
    hombro_der: hombro, codo_der: codo, muneca_der: muneca, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo,
    talon_der: { x: tobillo.x - 10, y: tobillo.y - 30 }, punta_der: { x: tobillo.x + 5, y: tobillo.y + 15 },
  }, miraDerecha);
}

test("flexiones con rodillas: bien hechas no tienen errores y la cadera caída se ve", () => {
  const arriba = { c: 30, cad: 0 }, abajo = { c: 8, cad: 0 };
  const r = flexiones.rodillas.analizar(serie(flexionRodillasReal, reps(arriba, abajo, 3, { ida: 1.2 })));
  assert.equal(r.repeticiones.length, 3);
  assert.deepEqual(tipos(r), [[], [], []]);
  const caida = flexiones.rodillas.analizar(serie(flexionRodillasReal, reps({ c: 30, cad: 60 }, { c: 8, cad: 60 }, 2, { ida: 1.2 })));
  assert.ok(tipos(caida)[0].includes("caderaCaida"), JSON.stringify(tipos(caida)));
});
