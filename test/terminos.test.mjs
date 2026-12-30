import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { TERMINOS, hayQueAvisar, aceptacion, versionAceptada } from "../js/terminos.js";

const raiz = new URL("..", import.meta.url);

test("1.36: avisa si nunca aceptó o aceptó otra versión", () => {
  assert.equal(hayQueAvisar(null), true);
  assert.equal(hayQueAvisar("2020-01-01"), true);
  assert.equal(hayQueAvisar(TERMINOS), false);
});

test("1.36: guarda la versión aceptada y lee lo guardado", () => {
  const g = aceptacion(new Date("2026-12-30T12:00:00Z"));
  assert.equal(versionAceptada(g), TERMINOS);
  assert.equal(JSON.parse(g).fecha, "2026-12-30T12:00:00.000Z");
  assert.equal(versionAceptada(null), null);
  assert.equal(versionAceptada("{roto"), null);
});

test("1.36: la página de términos tiene la fecha de la versión y lo esencial", () => {
  const html = readFileSync(new URL("terminos.html", raiz), "utf8");
  const [a, m, d] = TERMINOS.split("-").map(Number);
  const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  assert.match(html, new RegExp(`${d} de ${meses[m - 1]} de ${a}`));
  for (const tema of [/no es atención médica/i, /personaje/i, /consentimiento/i, /24\.240/, /privacidad\.html/, /Mendoza/]) {
    assert.match(html, tema);
  }
});

test("1.36: el inicio, la presentación y el permiso enlazan los términos", () => {
  const html = readFileSync(new URL("index.html", raiz), "utf8");
  assert.ok((html.match(/href="terminos\.html"/g) ?? []).length >= 3);
});
