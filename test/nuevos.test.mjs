// Fondos en paralelas, puente de glúteos, marcha en el lugar, guerrero I y
// cobra, con esqueletos sintéticos de perfil (en píxeles).

import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos } from "../js/geometria.js";
import { analizarFondos } from "../js/fondos.js";
import { puente, marcha } from "../js/movilidad.js";
import { guerrero, cobra } from "../js/yoga.js";
import { serieHipThrust } from "./esqueletos.mjs";

const tipos = (r) => r.repeticiones.map((rep) => rep.problemas.map((p) => p.tipo));
const rad = (g) => (g * Math.PI) / 180;
const dir = (g) => ({ x: Math.cos(rad(g)), y: -Math.sin(rad(g)) }); // 0 = +x, 90 = arriba
const mas = (p, v, l) => ({ x: p.x + v.x * l, y: p.y + v.y * l });
const cerca = (real, esperado, tol = 1.5) => assert.ok(Math.abs(real - esperado) <= tol, `${real} ≠ ${esperado}`);

/** Puntos con visibilidad; el lado izquierdo, si falta, superpuesto y poco visible. */
function cuerpo(puntos, { miraDerecha = true } = {}) {
  const p = {};
  for (const [n, q] of Object.entries(puntos)) {
    p[n] = { x: miraDerecha ? q.x : 1000 - q.x, y: q.y, v: q.v ?? 0.9 };
  }
  for (const n of Object.keys(p)) {
    const otro = n.replace("_der", "_izq");
    if (n.endsWith("_der") && !p[otro]) p[otro] = { ...p[n], v: 0.3 };
  }
  return p;
}

/** [[postura, segundos]] → cuadros, interpolando los números entre posturas. */
function serie(construir, claves, fps = 15) {
  const posturas = [];
  let anterior = claves[0][0];
  for (const [postura, segundos] of claves) {
    const n = Math.round(segundos * fps);
    for (let i = 1; i <= n; i++) {
      const r = {};
      for (const k of Object.keys(postura)) {
        r[k] = typeof postura[k] === "number" ? (anterior[k] ?? postura[k]) + (postura[k] - (anterior[k] ?? postura[k])) * (i / n) : postura[k];
      }
      posturas.push(r);
    }
    anterior = postura;
  }
  return posturas.map((postura, i) => ({ t: i / fps, a: angulos(construir(postura), "der") }));
}
const quieto = (construir, postura, segundos = 20, fps = 15) =>
  Array.from({ length: segundos * fps }, (_, i) => ({ t: i / fps, a: angulos(construir(postura), "der") }));

// ─── Fondos ───

/** codo: flexión del codo (el antebrazo vertical, la mano en la barra); tronco: inclinación hacia adelante. */
function fondo({ codo = 5, tronco = 10, miraDerecha = true } = {}) {
  const muneca = { x: 500, y: 600 };
  const codoP = mas(muneca, dir(90), 130);
  const hombro = mas(codoP, dir(90 - codo), 140);
  const cadera = mas(hombro, dir(-90 - tronco), 250);
  const rodilla = mas(cadera, dir(-100), 200);
  const tobillo = mas(rodilla, dir(-170), 200);
  return cuerpo({ hombro_der: hombro, codo_der: codoP, muneca_der: muneca, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo }, { miraDerecha });
}
const fondos = (abajo, arriba = { codo: 5 }, reps = 5) => {
  const claves = [[arriba, 1]];
  for (let i = 0; i < reps; i++) claves.push([abajo, 1], [abajo, 0.2], [arriba, 1], [arriba, 0.4]);
  return claves;
};

test("fondos: mide el codo y el hombro respecto del codo", () => {
  for (const miraDerecha of [true, false]) {
    const a = angulos(fondo({ codo: 100, tronco: 20, miraDerecha }), "der");
    cerca(a.codo, 100);
    assert.ok(a.hombroBajoCodo > 0.05 && a.hombroBajoCodo < 0.15, `${a.hombroBajoCodo}`);
    cerca(Math.abs(a.tronco), 20);
    assert.ok(angulos(fondo({ codo: 70, miraDerecha }), "der").hombroBajoCodo < 0);
  }
});

test("fondos: bien hechos no tienen errores", () => {
  const r = analizarFondos(serie(fondo, fondos({ codo: 100, tronco: 20 })));
  assert.equal(r.repeticiones.length, 5);
  assert.deepEqual(tipos(r), [[], [], [], [], []]);
  assert.equal(r.puntaje, 100);
});

test("fondos: detecta cada error", () => {
  assert.deepEqual(tipos(analizarFondos(serie(fondo, fondos({ codo: 70, tronco: 15 }))))[0], ["profundidad"]);
  assert.deepEqual(tipos(analizarFondos(serie(fondo, fondos({ codo: 145, tronco: 20 }))))[0], ["deMas"]);
  assert.deepEqual(tipos(analizarFondos(serie(fondo, fondos({ codo: 100, tronco: 20 }, { codo: 40 }))))[1], ["sinExtender"]);
  assert.deepEqual(tipos(analizarFondos(serie(fondo, fondos({ codo: 100, tronco: 50 }))))[0], ["inclinado"]);
});

// ─── Puente de glúteos ───

const puentes = (arriba, bajada = 1, reps = 4) => {
  const claves = [[{ cadera: 70 }, 1]];
  for (let i = 0; i < reps; i++) claves.push([arriba, 1], [arriba, 0.5], [{ cadera: 70 }, bajada], [{ cadera: 70 }, 0.6]);
  return claves;
};
const cuadrosPuente = (claves) => serieHipThrust(claves).map(({ t, p }) => ({ t, a: angulos(p, "der") }));

test("puente: bien hecho no tiene errores", () => {
  const r = puente.analizar(cuadrosPuente(puentes({ cadera: 2 })));
  assert.equal(r.repeticiones.length, 4);
  assert.deepEqual(tipos(r), [[], [], [], []]);
  assert.deepEqual(r.avisos, []);
});

test("puente: detecta cada error", () => {
  assert.deepEqual(tipos(puente.analizar(cuadrosPuente(puentes({ cadera: 35 }))))[0], ["recorrido"]);
  assert.deepEqual(tipos(puente.analizar(cuadrosPuente(puentes({ cadera: -25 }))))[0], ["arqueo"]);
  assert.deepEqual(tipos(puente.analizar(cuadrosPuente(puentes({ cadera: 2 }, 0.3))))[0], ["rapida"]);
});

// ─── Marcha en el lugar ───

/** izq, der: cuánto sube cada muslo desde la vertical; tronco: inclinación. */
function marchando({ izq = 0, der = 0, tronco = 2, miraDerecha = true } = {}) {
  const cadera = { x: 500, y: 400 };
  const hombro = mas(cadera, dir(90 - tronco), 250);
  const pierna = (e) => {
    const rodilla = mas(cadera, dir(-90 + e), 200);
    return [rodilla, mas(rodilla, dir(-90), 200)];
  };
  const [rd, td] = pierna(der), [ri, ti] = pierna(izq);
  return cuerpo({
    hombro_der: hombro, cadera_der: cadera, rodilla_der: rd, tobillo_der: td,
    talon_der: { x: td.x - 20, y: td.y + 30 }, punta_der: { x: td.x + 60, y: td.y + 30 },
    cadera_izq: { ...cadera, v: 0.6 }, rodilla_izq: { ...ri, v: 0.6 }, tobillo_izq: { ...ti, v: 0.6 },
  }, { miraDerecha });
}
const pasos = (alto, n, tronco = 2) => {
  const claves = [[{ izq: 0, der: 0, tronco }, 0.5]];
  for (let i = 0; i < n / 2; i++) {
    // Una pierna baja mientras la otra sube: juntas no vuelven a cero.
    claves.push([{ izq: 0, der: alto, tronco }, 0.5], [{ izq: alto, der: 0, tronco }, 0.6]);
  }
  claves.push([{ izq: 0, der: 0, tronco }, 0.6], [{ izq: 0, der: 0, tronco }, 0.5]);
  return claves;
};

test("marcha: cuenta cada paso de las dos piernas", () => {
  const r = marcha.analizar(serie(marchando, pasos(70, 20)));
  assert.equal(r.repeticiones.length, 20);
  assert.ok(r.repeticiones.every((rep) => rep.problemas.length === 0), JSON.stringify(tipos(r)));
  assert.deepEqual(r.avisos, []);
});

test("marcha: rodilla baja, cuerpo inclinado y pocos pasos", () => {
  const baja = marcha.analizar(serie(marchando, pasos(35, 20)));
  assert.equal(baja.repeticiones.length, 20);
  assert.ok(tipos(baja).every((t) => t.includes("baja")));
  assert.ok(tipos(marcha.analizar(serie(marchando, pasos(70, 20, 25)))).every((t) => t.includes("inclinado")));
  assert.match(marcha.analizar(serie(marchando, pasos(70, 10))).avisos[0], /Contamos 10 pasos/);
});

// ─── Guerrero I ───

/** rodilla: flexión de la de adelante; tibia: su inclinación; trasera: flexión de la de atrás. */
function guerreroPuntos({ rodilla = 90, tibia = 5, trasera = 8, tronco = 5, miraDerecha = true } = {}) {
  const tobillo = { x: 650, y: 800 };
  const rod = mas(tobillo, dir(90 - tibia), 200);
  const cadera = mas(rod, dir(90 - tibia + rodilla), 200);
  const hombro = mas(cadera, dir(90 - tronco), 250);
  const rodT = mas(cadera, dir(-90 - 55), 200);
  const tobT = mas(rodT, dir(-90 - 55 + trasera), 200);
  return cuerpo({
    hombro_der: hombro, cadera_der: cadera, rodilla_der: rod, tobillo_der: tobillo,
    talon_der: { x: tobillo.x - 20, y: tobillo.y + 30 }, punta_der: { x: tobillo.x + 60, y: tobillo.y + 30 },
    cadera_izq: { ...cadera, v: 0.5 }, rodilla_izq: { ...rodT, v: 0.5 }, tobillo_izq: { ...tobT, v: 0.5 },
  }, { miraDerecha });
}

test("guerrero: mide las dos rodillas", () => {
  for (const miraDerecha of [true, false]) {
    const a = angulos(guerreroPuntos({ rodilla: 85, tibia: 12, trasera: 20, miraDerecha }), "der");
    cerca(a.rodillaDelantera, 85);
    cerca(a.tibiaDelantera, 12);
    cerca(a.rodillaTrasera, 20);
  }
});

test("guerrero: bien hecho no tiene errores y mide el tiempo", () => {
  const r = guerrero.analizar(quieto(guerreroPuntos, {}));
  assert.deepEqual(tipos(r), [[]]);
  assert.equal(r.puntaje, 100);
  assert.ok(Math.abs(r.segundos - 20) <= 1, `segundos ${r.segundos}`);
});

test("guerrero: detecta cada error, y parado no es la postura", () => {
  assert.deepEqual(tipos(guerrero.analizar(quieto(guerreroPuntos, { rodilla: 40 }))), [["poca"]]);
  assert.deepEqual(tipos(guerrero.analizar(quieto(guerreroPuntos, { tibia: 32 }))), [["rodillaAdelante"]]);
  assert.deepEqual(tipos(guerrero.analizar(quieto(guerreroPuntos, { trasera: 38 }))), [["piernaAtras"]]);
  assert.deepEqual(tipos(guerrero.analizar(quieto(guerreroPuntos, { tronco: 40 }))), [["inclinado"]]);
  assert.equal(guerrero.analizar(quieto(guerreroPuntos, { rodilla: 5, tibia: 2 })).repeticiones.length, 0);
});

// ─── Cobra ───

/** tronco: elevación del pecho; cadera: cuánto se despega (en largos de tibia); codo: flexión; cabeza: hacia atrás respecto del tronco. */
function cobraPuntos({ tronco = 30, cadera = 0, codo = 25, cabeza = 10, miraDerecha = true } = {}) {
  const tobillo = { x: 200, y: 800 };
  const rodilla = { x: 400, y: 800 };
  const cad = { x: 600, y: 800 - cadera * 200 };
  const hombro = mas(cad, dir(tronco), 250);
  const codoP = mas(hombro, dir(-90 - codo / 2), 140);
  const muneca = mas(codoP, dir(-90 + codo / 2), 140);
  const oreja = mas(hombro, dir(tronco + cabeza), 80);
  return cuerpo({ hombro_der: hombro, codo_der: codoP, muneca_der: muneca, cadera_der: cad, rodilla_der: rodilla, tobillo_der: tobillo, oreja_der: oreja }, { miraDerecha });
}

test("cobra: bien hecha no tiene errores", () => {
  for (const miraDerecha of [true, false]) {
    const r = cobra.analizar(quieto(cobraPuntos, { miraDerecha }));
    assert.deepEqual(tipos(r), [[]]);
    assert.equal(r.puntaje, 100);
  }
});

test("cobra: detecta cada error, y acostada sin subir no es la postura", () => {
  assert.deepEqual(tipos(cobra.analizar(quieto(cobraPuntos, { codo: 3 }))), [["codos"]]);
  assert.deepEqual(tipos(cobra.analizar(quieto(cobraPuntos, { cadera: 0.32 }))), [["cadera"]]);
  assert.deepEqual(tipos(cobra.analizar(quieto(cobraPuntos, { cabeza: 50 }))), [["cuello"]]);
  assert.equal(cobra.analizar(quieto(cobraPuntos, { tronco: 3 })).repeticiones.length, 0);
});
