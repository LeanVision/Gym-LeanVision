// El buscador (js/buscador.js) y las formas más fáciles y más difíciles (js/variantes.js).

import { test } from "node:test";
import assert from "node:assert/strict";

import { EJERCICIOS } from "../js/ejercicios.js";
import * as buscador from "../js/buscador.js";
import { ESCALERAS, vecinos, listoParaSubir } from "../js/variantes.js";

test("las escaleras y las zonas solo nombran ejercicios que existen", () => {
  for (const escalera of ESCALERAS) for (const id of escalera) assert.ok(EJERCICIOS[id], id);
  for (const z of Object.values(buscador.ZONAS)) for (const id of z.ejercicios) assert.ok(EJERCICIOS[id], id);
});

test("cada ejercicio está en al menos una zona y en una disciplina", () => {
  for (const id of Object.keys(EJERCICIOS)) {
    assert.ok(Object.values(buscador.ZONAS).some((z) => z.ejercicios.includes(id)), id);
    assert.ok(buscador.disciplinaDe(id), id);
  }
});

test("buscar no distingue tildes ni mayúsculas y pone primero el nombre", () => {
  assert.equal(buscador.buscar("BICEPS")[0], "curl");
  assert.equal(buscador.buscar("búlgara")[0], "bulgara");
  assert.deepEqual(buscador.buscar("plancha"), ["plancha", "planchaAlta"]);
  assert.deepEqual(buscador.buscar("flexiones").slice(0, 3), ["flexiones", "flexionesRodillas", "flexionesInclinadas"]);
});

test("buscar por zona o disciplina encuentra los de esa zona", () => {
  const piernas = buscador.buscar("piernas");
  for (const id of ["sentadilla", "bulgara", "pararseSilla"]) assert.ok(piernas.includes(id), id);
  assert.ok(buscador.buscar("panza").includes("plancha"));
  assert.ok(buscador.buscar("yoga equilibrio").includes("bote"));
  assert.ok(!buscador.buscar("yoga equilibrio").includes("talones"));
});

test("sin texto o sin coincidencias no devuelve nada", () => {
  assert.deepEqual(buscador.buscar(""), []);
  assert.deepEqual(buscador.buscar("  a "), []);
  assert.deepEqual(buscador.buscar("natacion"), []);
});

test("deZona respeta el orden del catálogo", () => {
  const orden = Object.keys(EJERCICIOS);
  const ids = buscador.deZona("abdomen");
  assert.deepEqual(ids, [...ids].sort((a, b) => orden.indexOf(a) - orden.indexOf(b)));
  assert.deepEqual(buscador.deZona("nada"), []);
});

test("los remos van a gym aunque gym liste el grupo", () => {
  assert.equal(buscador.disciplinaDe("remoPolea"), "gym");
  assert.equal(buscador.disciplinaDe("plancha"), "calistenia");
});

test("vecinos: el escalón de al lado en cada escalera", () => {
  assert.deepEqual(vecinos("flexionesRodillas"), { facil: ["flexionesInclinadas"], dificil: ["flexiones"] });
  assert.deepEqual(vecinos("flexionesInclinadas"), { facil: [], dificil: ["flexionesRodillas"] });
  // La búlgara está en dos escaleras: sus dos formas más fáciles.
  assert.deepEqual(vecinos("bulgara"), { facil: ["sentadillaGoblet", "estocadas"], dificil: [] });
  assert.deepEqual(vecinos("cobra"), { facil: [], dificil: [] });
});

test("ninguna escalera repite un ejercicio ni sube y baja a la vez", () => {
  for (const escalera of ESCALERAS) assert.equal(new Set(escalera).size, escalera.length);
  for (const id of Object.keys(EJERCICIOS)) {
    const { facil, dificil } = vecinos(id);
    assert.ok(!facil.some((x) => dificil.includes(x)), id);
  }
});

test("listo para subir: las dos últimas series con 85 o más", () => {
  const s = (ejercicio, puntaje) => ({ ejercicio, puntaje });
  assert.ok(listoParaSubir([s("flexionesRodillas", 90), s("curl", 20), s("flexionesRodillas", 85)], "flexionesRodillas"));
  assert.ok(!listoParaSubir([s("flexionesRodillas", 90), s("flexionesRodillas", 70), s("flexionesRodillas", 95)], "flexionesRodillas"));
  assert.ok(!listoParaSubir([s("flexionesRodillas", 99)], "flexionesRodillas"));
  assert.ok(!listoParaSubir([s("flexionesRodillas", null), s("flexionesRodillas", 90)], "flexionesRodillas"));
});
