import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos } from "../js/geometria.js";
import { pararse, talones } from "../js/movilidad.js";
import { perfil } from "./esqueletos.mjs";

const SENTADO = { rodilla: 92, tibia: 2, tronco: 8 };
const PARADO = { rodilla: 5, tibia: 2, tronco: 3 };
const CAMPOS = ["rodilla", "tibia", "tronco", "talon"];

/**
 * Persona de perfil a partir de posturas clave [[postura, segundos]].
 * manos: "pecho" (brazos cruzados) o "muslos" (se ayuda con las manos).
 */
function serie(claves, fps = 15) {
  const posturas = [];
  let anterior = claves[0][0];
  for (const [postura, segundos] of claves) {
    const n = Math.max(1, Math.round(segundos * fps));
    for (let i = 1; i <= n; i++) {
      const r = { ...postura };
      for (const k of CAMPOS) r[k] = (anterior[k] ?? 0) + ((postura[k] ?? 0) - (anterior[k] ?? 0)) * (i / n);
      posturas.push(r);
    }
    anterior = postura;
  }
  return posturas.map((postura, i) => {
    const p = perfil(postura);
    const { hombro_der: h, cadera_der: c } = p;
    p.muneca_der = postura.manos === "muslos"
      ? { x: c.x + 80, y: c.y - 10, v: 0.9 }
      : { x: h.x + 30, y: h.y + 100, v: 0.9 };
    return { t: i / fps, a: angulos(p, "der") };
  });
}

/** n veces: se para en `subida` s, queda parado `arriba` s y se sienta en `bajada` s. */
function levantadas(n, { parado = PARADO, subida = 1, arriba = 0.4, bajada = 1, manos = "pecho", pausa = 0.4, sentado = SENTADO } = {}) {
  const s = { ...sentado, manos }, p = { ...parado, manos };
  const claves = [[s, 1]];
  for (let i = 0; i < n; i++) claves.push([p, subida], [p, arriba], [s, bajada], [s, pausa]);
  return claves;
}

const tipos = (r) => r.repeticiones.map((rep) => rep.problemas.map((p) => p.tipo));

test("pararse: cuenta cada vez que se para y bien hecho no tiene errores", () => {
  const r = pararse.analizar(serie(levantadas(4)));
  assert.deepEqual(tipos(r), [[], [], [], []]);
  assert.equal(r.puntaje, 100);
  assert.deepEqual(r.avisos, []);
  assert.equal(r.conteo, null); // el video dura menos de 30 s
});

test("pararse: marca si no se paró del todo y si se sentó de golpe", () => {
  const claves = [[{ ...SENTADO, manos: "pecho" }, 1],
    [PARADO, 1], [PARADO, 0.4], [SENTADO, 1], [SENTADO, 0.4],
    [{ rodilla: 32, tibia: 2, tronco: 20 }, 1], [{ rodilla: 32, tibia: 2, tronco: 20 }, 0.4], [SENTADO, 1], [SENTADO, 0.4],
    [PARADO, 1], [PARADO, 0.4], [SENTADO, 0.25], [SENTADO, 0.6]];
  assert.deepEqual(tipos(pararse.analizar(serie(claves))), [[], ["noParado"], ["deGolpe"]]);
});

test("pararse: si se ayuda con las manos lo avisa, pero no es un error", () => {
  const r = pararse.analizar(serie(levantadas(3, { manos: "muslos" })));
  assert.deepEqual(tipos(r), [[], [], []]);
  assert.match(r.avisos[0], /manos en 3 de 3/);
});

test("pararse: con 30 segundos de video da la prueba de 30 segundos", () => {
  // 12 veces de 2,8 s: entran 11 enteras y la 12.ª ya va por la mitad a los 30 s.
  const r = pararse.analizar(serie(levantadas(12, { subida: 0.9, arriba: 0.3, bajada: 1, pausa: 0.6 })));
  assert.equal(r.repeticiones.length, 12);
  assert.ok(r.conteo >= 10 && r.conteo <= 12, `conteo ${r.conteo}`);
  assert.ok(r.avisos.some((a) => /En los primeros 30 segundos te paraste del todo/.test(a) && /Rikli/.test(a)));
});

test("pararse: si empieza parado, no cuenta esa primera vez", () => {
  const claves = [[{ ...PARADO, manos: "pecho" }, 1], [SENTADO, 1], [SENTADO, 0.4], [PARADO, 1], [PARADO, 0.4], [SENTADO, 1], [SENTADO, 0.4]];
  assert.equal(pararse.analizar(serie(claves)).repeticiones.length, 1);
});

test("puntas de pie: cuenta las subidas y detecta cada error", () => {
  const abajo = { ...PARADO };
  const arriba = { ...PARADO, talon: 0.2 };
  const claves = [[abajo, 1]];
  const rep = (a, bajada = 1.5) => claves.push([a, 1], [a, 0.5], [abajo, bajada], [abajo, 0.5]);
  rep(arriba);
  rep({ ...PARADO, talon: 0.06 });            // sube poco
  rep({ ...arriba, rodilla: 40, tibia: 25 }); // rodillas dobladas
  rep({ ...arriba, tronco: 30 });             // inclinado hacia la silla
  rep(arriba, 0.4);                           // baja rápido
  const r = talones.analizar(serie(claves));
  assert.deepEqual(tipos(r), [[], ["corta"], ["rodillas"], ["inclinado"], ["rapida"]]);
});
