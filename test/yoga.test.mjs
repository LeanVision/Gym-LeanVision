import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos } from "../js/geometria.js";
import { silla, perro } from "../js/yoga.js";
import { secuencia } from "./esqueletos.mjs";

const tipos = (r) => r.repeticiones.map((rep) => rep.problemas.map((p) => p.tipo));
const DE_PIE = { rodilla: 5, tibia: 2, tronco: 3, talon: 0 };
const SILLA = { rodilla: 90, tibia: 30, tronco: 35, talon: 0 };

// Las manos en el pecho (secuencia() las pone a la altura de la rodilla).
const cuadrosDe = (serie) => serie.map(({ t, p }) => {
  p.muneca_der = { x: p.hombro_der.x + 30, y: p.hombro_der.y + 100, v: 0.9 };
  return { t, a: angulos(p, "der") };
});
/** De pie, baja a la postura, la sostiene `segundos` y vuelve a subir. */
const sostener = (postura, segundos = 20) => cuadrosDe(secuencia([[DE_PIE, 1], [postura, 1.5], [postura, segundos], [DE_PIE, 1.5], [DE_PIE, 1]]));

test("silla: bien hecha no tiene errores y mide el tiempo", () => {
  const r = silla.analizar(sostener(SILLA));
  assert.deepEqual(tipos(r), [[]]);
  assert.equal(r.puntaje, 100);
  assert.ok(Math.abs(r.segundos - 20) <= 2, `segundos ${r.segundos}`);
  assert.deepEqual(r.avisos, []);
});

test("silla: detecta cada error", () => {
  assert.deepEqual(tipos(silla.analizar(sostener({ ...SILLA, rodilla: 50, tibia: 15 }))), [["poca"]]);
  assert.deepEqual(tipos(silla.analizar(sostener({ ...SILLA, tronco: 62 }))), [["adelante"]]);
  assert.deepEqual(tipos(silla.analizar(sostener({ ...SILLA, talon: 0.15 }))), [["talones"]]);
});

test("silla: sostenida poco tiempo lo avisa, y unas sentadillas no cuentan como postura", () => {
  assert.match(silla.analizar(sostener(SILLA, 6)).avisos[0], /5 respiraciones/);
  const sentadillas = [[DE_PIE, 1]];
  for (let i = 0; i < 4; i++) sentadillas.push([SILLA, 1.5], [DE_PIE, 1.5]);
  assert.equal(silla.analizar(cuadrosDe(secuencia(sentadillas))).repeticiones.length, 0);
});

// Perro boca abajo de perfil, mirando a +x (las manos adelante).
const rad = (g) => (g * Math.PI) / 180;
const dir = (g) => ({ x: Math.cos(rad(g)), y: -Math.sin(rad(g)) }); // 0 = +x, 90 = arriba
const mas = (p, v, l) => ({ x: p.x + v.x * l, y: p.y + v.y * l });
/** cierre: ángulo entre las piernas y el tronco; brazos: desvío de los brazos respecto del tronco (+ = el hombro baja). */
function perroPuntos({ cierre = 85, brazos = 0, piernas = 55 } = {}) {
  const tobillo = { x: 200, y: 800 };
  const cadera = mas(tobillo, dir(piernas), 400);
  const rodilla = mas(tobillo, dir(piernas), 200);
  const gTronco = piernas + 180 + cierre; // desde la cadera, hacia las manos (abajo y adelante)
  const hombro = mas(cadera, dir(gTronco), 250);
  const muneca = mas(hombro, dir(gTronco + brazos), 230);
  const codo = mas(hombro, dir(gTronco + brazos), 115);
  const puntos = {
    tobillo_der: tobillo, rodilla_der: rodilla, cadera_der: cadera, hombro_der: hombro, codo_der: codo, muneca_der: muneca,
    talon_der: { x: tobillo.x - 15, y: tobillo.y + 10 }, punta_der: { x: tobillo.x + 50, y: tobillo.y + 30 },
  };
  const p = {};
  for (const [n, q] of Object.entries(puntos)) {
    p[n] = { ...q, v: 0.9 };
    p[n.replace("_der", "_izq")] = { ...q, v: 0.3 };
  }
  return p;
}
const perroSostenido = (postura, segundos = 20, fps = 15) => {
  const n = segundos * fps;
  return Array.from({ length: n }, (_, i) => ({ t: i / fps, a: angulos(perroPuntos(postura), "der") }));
};

test("perro: mide la cadera y la línea de los brazos", () => {
  const a = angulos(perroPuntos({ cierre: 85 }), "der");
  assert.ok(Math.abs(a.cadera - 95) <= 1, `cadera ${a.cadera}`);
  assert.ok(Math.abs(a.lineaBrazos) <= 1, `línea ${a.lineaBrazos}`);
  assert.ok(angulos(perroPuntos({ brazos: 30 }), "der").lineaBrazos > 25);
  assert.ok(angulos(perroPuntos({ brazos: -30 }), "der").lineaBrazos < -20);
});

test("perro: bien hecho no tiene errores y detecta cada error", () => {
  assert.deepEqual(tipos(perro.analizar(perroSostenido({}))), [[]]);
  assert.deepEqual(tipos(perro.analizar(perroSostenido({ cierre: 125, piernas: 45 }))), [["caderaBaja"]]);
  assert.deepEqual(tipos(perro.analizar(perroSostenido({ cierre: 40, piernas: 70 }))), [["corta"]]);
  assert.deepEqual(tipos(perro.analizar(perroSostenido({ brazos: -35 }))), [["espaldaRedonda"]]);
  assert.deepEqual(tipos(perro.analizar(perroSostenido({ brazos: 30 }))), [["hombroHundido"]]);
});

test("perro: parado no es la postura", () => {
  assert.equal(perro.analizar(cuadrosDe(secuencia([[DE_PIE, 10]]))).repeticiones.length, 0);
});
