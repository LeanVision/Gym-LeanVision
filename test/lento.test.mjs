// 1.46, celulares lentos: el suavizado rápido da lo mismo que el de antes,
// en vivo se reanaliza solo lo último, cuánto falta en palabras y los
// cuadros se achican antes de pasar al modelo.
import { test } from "node:test";
import assert from "node:assert/strict";

import { prepararPoses, ajustar, RADIO } from "../js/suavizado.js";
import { crearSeguimiento, EN_VIVO } from "../js/envivo.js";
import { faltan, achicador } from "../js/pose.js";
import { angulos } from "../js/geometria.js";
import { analizarSentadilla, PROBLEMAS } from "../js/sentadilla.js";
import { sentadillas } from "./esqueletos.mjs";

// El suavizado de antes de 1.46, con ajustar() por cada coordenada.
function suavizarComoAntes(serie, radio) {
  const CAMPOS = ["x", "y", "z", "visibility"];
  return serie.map((base, i) => {
    const desde = Math.max(0, i - radio), hasta = Math.min(serie.length - 1, i + radio);
    const parejo = i - desde === hasta - i;
    return base.map((punto, j) => {
      const ks = [], ws = [], cols = { x: [], y: [], z: [], visibility: [] };
      for (let k = desde; k <= hasta; k++) {
        const q = serie[k][j];
        ks.push(k - i);
        ws.push(Math.max(0.05, q.visibility ?? 1));
        for (const c of CAMPOS) cols[c].push(q[c]);
      }
      const grado = ks.length < 3 ? 0 : parejo ? 2 : 1;
      const r = {};
      for (const c of CAMPOS) r[c] = ajustar(ks, cols[c], ws, c === "visibility" ? 0 : grado);
      return r;
    });
  });
}

test("el suavizado nuevo da lo mismo que el de antes", () => {
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const fps = 15;
  const poses = Array.from({ length: 60 }, (_, i) => ({
    t: i / fps,
    landmarks: Array.from({ length: 33 }, (_, j) => ({ x: 0.5 + 0.1 * Math.sin(i / 5 + j) + 0.01 * azar(), y: 0.5 + 0.01 * azar(), z: azar(), visibility: 0.5 + 0.5 * azar() })),
  }));
  const nuevo = prepararPoses(poses, { limpiar: false }).poses;
  const antes = suavizarComoAntes(poses.map((p) => p.landmarks), Math.round(RADIO * fps));
  let peor = 0;
  nuevo.forEach((p, i) => p.landmarks.forEach((q, j) => {
    for (const c of ["x", "y", "z", "visibility"]) peor = Math.max(peor, Math.abs(q[c] - antes[i][j][c]));
  }));
  assert.ok(peor < 1e-9, `diferencia ${peor}`);
});

const BUENA = { rodilla: 115, tibia: 25, tronco: 35 };
const analizar = (poses) => analizarSentadilla(poses.map((x) => ({ t: x.t, a: x.landmarks ? angulos(x.p, "der") : null })));

test("en vivo, una serie larga: cuenta todas y reanaliza solo lo último", () => {
  let mayor = 0;
  const s = crearSeguimiento({
    analizar: (poses) => { mayor = Math.max(mayor, poses.length); return analizar(poses); },
    problemas: PROBLEMAS,
  });
  const fps = 15;
  const serie = sentadillas(Array.from({ length: 30 }, () => ({ fondo: BUENA })), { fps, pausa: 1.5 });
  const numeros = [];
  for (const { t, p } of serie) for (const e of s.agregar({ t, p, landmarks: true })) if (e.tipo === "rep") numeros.push(e.numero);
  assert.ok(serie.at(-1).t > 100, "la serie dura más de 100 s");
  assert.deepEqual(numeros, Array.from({ length: 30 }, (_, i) => i + 1));
  // Antes: la serie entera (más de 1500 poses) en cada análisis.
  assert.ok(mayor <= EN_VIVO.ventana * fps + 2, `analizó ${mayor} poses de una vez`);
});

test("en vivo: si el análisis tarda, se espera más entre uno y otro", () => {
  let veces = 0;
  const lento = (poses) => { veces++; const fin = performance.now() + 40; while (performance.now() < fin); return analizar(poses); };
  const s = crearSeguimiento({ analizar: lento, problemas: PROBLEMAS }, { ...EN_VIVO, cadaSegundos: 0.01 });
  const serie = sentadillas([{ fondo: BUENA }, { fondo: BUENA }], { pausa: 1.5 });
  for (const { t, p } of serie) s.agregar({ t, p, landmarks: true });
  // 40 ms × 4 = 0,16 s entre análisis como mínimo, en una serie de ~7 s.
  assert.ok(veces <= serie.at(-1).t / 0.16 + 1, `${veces} análisis`);
});

test("cuánto falta, en palabras", () => {
  assert.equal(faltan(1, 0.5), "");
  assert.equal(faltan(10, 0.01), "");
  assert.equal(faltan(10, 0.9), "Ya casi está.");
  assert.equal(faltan(20, 0.4), "Falta menos de un minuto.");
  assert.equal(faltan(30, 0.33), "Falta alrededor de un minuto.");
  assert.equal(faltan(60, 0.2), "Faltan unos 4 minutos.");
  assert.equal(faltan(60, 1), "");
});

test("sin página (en las pruebas) el achicador devuelve el mismo video", () => {
  const video = { videoWidth: 3840, videoHeight: 2160 };
  assert.equal(achicador(video)(), video);
});
