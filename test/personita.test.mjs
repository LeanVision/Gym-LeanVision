// La personita: apodo, pose y color, guardados solo en el celular (js/personita.js).

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

const almacen = new Map();
globalThis.localStorage = {
  getItem: (k) => (almacen.has(k) ? almacen.get(k) : null),
  setItem: (k, v) => almacen.set(k, String(v)),
  removeItem: (k) => almacen.delete(k),
};
const personita = await import("../js/personita.js");

beforeEach(() => almacen.clear());

test("sin nada guardado, una personita naranja festejando y sin apodo", () => {
  assert.deepEqual(personita.leer(), { nombre: "", pose: "brazos", color: "#FF7A59" });
});

test("guarda el apodo recortado y descarta poses o colores que no existen", () => {
  const p = personita.guardar({ nombre: "  Lucho  ", pose: "volando", color: "#000000" });
  assert.deepEqual(p, { nombre: "Lucho", pose: "brazos", color: "#FF7A59" });
  assert.deepEqual(personita.leer(), p);
  assert.equal(personita.guardar({ nombre: "x".repeat(40) }).nombre.length, personita.NOMBRE_MAXIMO);
});

test("cada pose tiene su dibujo y cada color su nombre", () => {
  assert.equal(Object.keys(personita.POSES).length, 6);
  for (const id of Object.keys(personita.POSES)) assert.match(personita.dibujo(id), /^<svg[\s\S]*<circle/);
  assert.equal(personita.COLORES.length, 6);
  assert.ok(personita.COLORES.every((c) => /^#[0-9A-F]{6}$/.test(c.valor) && c.texto));
});

test("si lo guardado está roto, vuelve a la personita de siempre", () => {
  almacen.set("personita", "{roto");
  assert.equal(personita.leer().pose, "brazos");
});
