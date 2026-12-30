import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos } from "../js/geometria.js";
import { crearMedidor, profundidades, PROFUNDIDAD } from "../js/profundidad.js";
import { EJERCICIOS } from "../js/ejercicios.js";
import { analizarSentadilla } from "../js/sentadilla.js";
import { perfil, sentadillas, serieFlexiones } from "./esqueletos.mjs";

const cuadrosDe = (serie) => serie.map(({ t, p }) => ({ t, a: angulos(p, "der") }));

test("cada ejercicio con barra existe y mide un ángulo", () => {
  for (const [id, def] of Object.entries(PROFUNDIDAD)) {
    assert.ok(EJERCICIOS[id], `${id} no es un ejercicio`);
    assert.ok([1, -1].includes(def.sentido));
    assert.ok(Number.isFinite(def.objetivo));
  }
  assert.equal(crearMedidor("plancha"), null);
  assert.equal(crearMedidor("curl"), null);
});

test("sentadilla: 0 % de pie, 100 % al llegar al paralelo (lo mismo que pide el análisis)", () => {
  const m = crearMedidor("sentadilla");
  const de = (postura) => m.medir(angulos(perfil(postura), "der"));
  assert.equal(de({ rodilla: 0 }).porcentaje, 0);
  const mitad = de({ rodilla: 60, tibia: 15 }).porcentaje;
  assert.ok(mitad > 20 && mitad < 80, `${mitad}`);
  // Muslo justo en el umbral: 100 %.
  const paralelo = de({ rodilla: 115, tibia: 25 });
  assert.equal(paralelo.porcentaje, 100);
  assert.equal(paralelo.llego, true);
});

test("marca hasta dónde llegaste en cada repetición", () => {
  const corta = { rodilla: 70, tibia: 15, tronco: 25 };
  const buena = { rodilla: 115, tibia: 25, tronco: 35 };
  const cuadros = cuadrosDe(sentadillas([{ fondo: corta }, { fondo: buena }]));
  const p = profundidades("sentadilla", cuadros);
  const r = analizarSentadilla(cuadros);
  assert.equal(r.repeticiones.length, 2);
  // Al terminar la primera (corta), la marca quedó por debajo del 100 % y el análisis marca poca profundidad.
  const finPrimera = cuadros.findIndex((c) => c.t >= r.repeticiones[0].tFin);
  const despues = p.slice(finPrimera).find((x) => x && x.porcentaje === 0);
  assert.ok(despues.mejor > 30 && despues.mejor < 100, `${despues.mejor}`);
  assert.ok(r.repeticiones[0].problemas.some((x) => x.tipo === "profundidad"));
  // La segunda llega.
  assert.equal(p.at(-1).mejor, 100);
  assert.equal(p.at(-1).llego, true);
  assert.ok(!r.repeticiones[1].problemas.some((x) => x.tipo === "profundidad"));
});

test("flexiones: los codos a 75° o más llenan la barra", () => {
  const cuadros = cuadrosDe(serieFlexiones([[{ codo: 5 }, 1], [{ codo: 95 }, 1], [{ codo: 5 }, 1]]));
  const p = profundidades("flexiones", cuadros).filter(Boolean);
  assert.equal(p[0].porcentaje, 0);
  assert.equal(Math.max(...p.map((x) => x.porcentaje)), 100);
});

test("si no se ve la parte que se mide, no inventa un valor", () => {
  const m = crearMedidor("flexiones");
  assert.equal(m.medir(null), null);
  assert.equal(m.medir({ codo: null }), null);
});

test("un primer cuadro ya agachado no deja la barra llena", () => {
  const m = crearMedidor("flexiones");
  // Empieza con los codos a 60°: el 0 % no puede quedar ahí.
  assert.ok(m.medir({ codo: 60 }).porcentaje > 0);
  assert.ok(m.medir({ codo: 60 }).porcentaje < 100);
});
