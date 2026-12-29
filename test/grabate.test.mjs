import { test } from "node:test";
import assert from "node:assert/strict";
import { escenas, dibujo, DURACION } from "../js/grabate.js";

test("1.31: el videito de cómo grabarte tiene cinco partes y termina en grabar", () => {
  const e = escenas();
  assert.deepEqual(e.map((x) => x.id), ["celular", "altura", "costado", "cuadro", "grabar"]);
  assert.equal(e[0].titulo, "Celular parado");
  assert.equal(escenas({ orientacion: "horizontal" })[0].titulo, "Celular acostado");
  assert.match(e.at(-1).texto, /no sale del celular/);
  for (const x of e) assert.ok(x.titulo && x.texto, x.id);
  assert.ok(DURACION >= 3000);
});

test("1.31: cada parte tiene su dibujo y las dos últimas llevan el muñequito en el celular", () => {
  for (const x of escenas()) assert.ok(dibujo(x.id).trim().length > 0, x.id);
  assert.match(dibujo("cuadro"), /class="g-figura"/);
  assert.match(dibujo("grabar", "horizontal"), /class="g-figura"/);
  assert.doesNotMatch(dibujo("altura"), /g-figura/);
  assert.match(dibujo("celular", "horizontal"), /a-acostado/);
  assert.equal(dibujo("otra"), "");
});
