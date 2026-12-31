// 1.45: los ejercicios de brazos cuentan aunque no se vean las piernas
// (flexiones filmadas de frente, en un video real), el codo se mide en 3D
// desde la diagonal y la toma de frente avisa lo que hay que cambiar.
import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos, angulosBrazos, conBrazos, codoEn3D, P } from "../js/geometria.js";
import { analizarFlexiones } from "../js/flexiones.js";
import { revisarToma } from "../js/calidad.js";
import { EJERCICIOS } from "../js/ejercicios.js";
import { serieFlexiones } from "./esqueletos.mjs";

const cerca = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);
const ARRIBA = { codo: 5 }, ABAJO = { codo: 95 };
const flexion = [[ABAJO, 1], [ARRIBA, 0.8], [ARRIBA, 0.5]];
// Sin las piernas: rodillas, tobillos y pies tapados.
const sinPiernas = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) =>
  [k, /rodilla|tobillo|talon|punta/.test(k) ? { ...v, v: 0.1 } : v]));
const tresFlexiones = () => serieFlexiones([[ARRIBA, 1], ...flexion, ...flexion, ...flexion]);
const cuadrosSinPiernas = () => tresFlexiones().map(({ t, p }) => {
  const q = sinPiernas(p);
  return { t, a: angulos(q, "der"), brazos: angulosBrazos(q, "der") };
});

test("sin piernas no hay ángulos del cuerpo entero, pero sí de los brazos", () => {
  const { p } = tresFlexiones()[0];
  const q = sinPiernas(p);
  assert.equal(angulos(q, "der"), null);
  const b = angulosBrazos(q, "der");
  assert.ok(b.parcial);
  cerca(b.codo, angulos(p, "der").codo, 0.5);
  assert.equal(b.lineaCadera, undefined);
});

test("sin hombro, codo o muñeca no hay brazos", () => {
  const q = sinPiernas(tresFlexiones()[0].p);
  assert.equal(angulosBrazos({ ...q, muneca_der: { ...q.muneca_der, v: 0 } }, "der"), null);
});

test("conBrazos completa sólo los cuadros sin cuerpo entero", () => {
  const lleno = { t: 0, a: { codo: 10 } };
  const parcial = { t: 1, a: null, brazos: { codo: 50, parcial: true } };
  const nada = { t: 2, a: null };
  const r = conBrazos([lleno, parcial, nada]);
  assert.equal(r[0], lleno);
  assert.equal(r[1].a.codo, 50);
  assert.equal(r[2].a, null);
});

test("flexiones sin piernas: cuenta las tres y avisa que no revisó la línea", () => {
  const cuadros = cuadrosSinPiernas();
  assert.equal(analizarFlexiones(cuadros).repeticiones.length, 0); // antes de 1.45
  const r = EJERCICIOS.flexiones.analizar(cuadros);
  assert.equal(r.repeticiones.length, 3);
  assert.ok(r.repeticiones.every((rep) => !rep.problemas.some((p) => p.tipo.startsWith("cadera"))));
  assert.match(r.avisos.join(" "), /no pudimos revisar la línea del cuerpo/);
});

test("con el cuerpo entero no cambia nada", () => {
  const cuadros = tresFlexiones().map(({ t, p }) => ({ t, a: angulos(p, "der") }));
  const r = EJERCICIOS.flexiones.analizar(cuadros);
  assert.equal(r.repeticiones.length, 3);
  assert.deepEqual(r.avisos, []);
});

test("el codo en 3D no depende de desde dónde se mire", () => {
  const mundo = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 }));
  const poner = (n, x, y, z) => { mundo[P[`${n}_izq`]] = { x, y, z }; };
  poner("hombro", 0, 0, 0); poner("codo", 0, 0.3, 0); poner("muneca", 0, 0.6, 0);
  cerca(codoEn3D(mundo, "izq"), 0);
  // Codo doblado a 90° hacia la cámara (de frente, la imagen no lo muestra).
  poner("muneca", 0, 0.3, -0.25);
  cerca(codoEn3D(mundo, "izq"), 90);
  poner("muneca", 0.2, 0.3, 0);
  cerca(codoEn3D(mundo, "izq"), 90);
});

test("de frente con las piernas tapadas: pide filmar de costado, no alejarse ni más luz", () => {
  const cuadros = cuadrosSinPiernas();
  const limpieza = { conPersona: cuadros.length, cruces: 0, descartados: 0, cuadrosConSaltos: 0, visibilidad: 0.6 };
  const deFrente = revisarToma(cuadros, { angulo: 75, desde3d: true }, undefined, limpieza);
  assert.equal(deFrente.avisos.length, 1);
  assert.match(deFrente.avisos[0], /casi de frente y tu cuerpo tapa las piernas/);
  // De costado sigue el aviso de siempre.
  const deCostado = revisarToma(cuadros, { angulo: 5, desde3d: false }, undefined, limpieza);
  assert.match(deCostado.avisos.join(" "), /Alejá el celular/);
  assert.match(deCostado.avisos.join(" "), /poca seguridad/);
});
