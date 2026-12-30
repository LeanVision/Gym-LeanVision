import { test } from "node:test";
import assert from "node:assert/strict";

import { estadoEn, formatoVideo, nombreArchivo, medidas } from "../js/compartir.js";

const reps = [
  { numero: 1, tInicio: 1, tFondo: 2, tFin: 3, puntaje: 100, problemas: [] },
  { numero: 2, tInicio: 4, tFondo: 5, tFin: 6, puntaje: 70, problemas: [{ tipo: "profundidad" }] },
];

test("cuenta las repeticiones terminadas y muestra el puntaje un rato", () => {
  assert.equal(estadoEn(0.5, { repeticiones: reps }).cuenta, 0);
  const a = estadoEn(3.2, { repeticiones: reps });
  assert.equal(a.cuenta, 1);
  assert.equal(a.unidad, "repetición");
  assert.deepEqual(a.ultima, { numero: 1, puntaje: 100, bien: true });
  assert.equal(estadoEn(4.7, { repeticiones: reps }).ultima, null);
  // En la segunda (con errores) el borde avisa.
  assert.equal(estadoEn(4.5, { repeticiones: reps }).enCurso, false);
  const fin = estadoEn(6.5, { repeticiones: reps });
  assert.equal(fin.cuenta, 2);
  assert.equal(fin.unidad, "repeticiones");
  assert.equal(fin.ultima.bien, false);
});

test("en las posturas cuenta los segundos sostenidos", () => {
  const postura = [{ numero: 1, tInicio: 2, tFin: 12, puntaje: 90, problemas: [] }];
  assert.equal(estadoEn(1, { repeticiones: postura, isometrico: true }).cuenta, 0);
  assert.equal(estadoEn(7.5, { repeticiones: postura, isometrico: true }).cuenta, 5);
  assert.equal(estadoEn(20, { repeticiones: postura, isometrico: true }).cuenta, 10);
  assert.equal(estadoEn(20, { repeticiones: postura, isometrico: true }).ultima, null);
});

test("la profundidad sale del cuadro más cercano", () => {
  const cuadros = [{ t: 0 }, { t: 1 }, { t: 2 }];
  const profundidad = [{ porcentaje: 0 }, { porcentaje: 50 }, null];
  assert.equal(estadoEn(1.1, { repeticiones: [], cuadros, profundidad }).profundidad.porcentaje, 50);
  assert.equal(estadoEn(2, { repeticiones: [], cuadros, profundidad }).profundidad, null);
});

test("nombre del archivo y formato", () => {
  assert.equal(nombreArchivo("Sentadilla búlgara", "video/mp4"), "movete-bien-sentadilla-bulgara.mp4");
  assert.equal(nombreArchivo("Flexiones de brazos", "video/webm;codecs=vp9"), "movete-bien-flexiones-de-brazos.webm");
  assert.equal(formatoVideo((f) => f.startsWith("video/webm")), "video/webm;codecs=vp9");
  assert.equal(formatoVideo(() => false), "");
});

test("achica los videos grandes y deja medidas pares", () => {
  assert.deepEqual(medidas(1920, 1080), { ancho: 1280, alto: 720 });
  assert.deepEqual(medidas(720, 1281), { ancho: 720, alto: 1280 });
  assert.deepEqual(medidas(641, 361), { ancho: 642, alto: 362 });
});
