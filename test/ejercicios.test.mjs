// Lo que todos los ejercicios tienen que tener bien armado.

import { test } from "node:test";
import assert from "node:assert/strict";

import { EJERCICIOS } from "../js/ejercicios.js";
import { SEGMENTOS } from "../js/dibujo.js";

test("cada error dice qué partes del cuerpo marcar en el video", () => {
  for (const [id, e] of Object.entries(EJERCICIOS)) {
    for (const [tipo, p] of Object.entries(e.problemas)) {
      assert.ok(Array.isArray(p.partes) && p.partes.length, `${id}.${tipo} no tiene partes`);
      for (const parte of p.partes) assert.ok(SEGMENTOS[parte], `${id}.${tipo}: parte desconocida "${parte}"`);
      assert.ok(p.momento == null || p.momento === "fin", `${id}.${tipo}: momento "${p.momento}"`);
      assert.ok(p.titulo && p.consejo && p.peso > 0, `${id}.${tipo} incompleto`);
    }
  }
});

test("cada ejercicio dice cómo poner el celular", async () => {
  const { EJERCICIOS, ORIENTACION } = await import("../js/ejercicios.js");
  for (const [clave, e] of Object.entries(EJERCICIOS)) {
    assert.ok(ORIENTACION[e.orientacion], `${clave} no tiene orientación del celular`);
  }
});

test("cada ejercicio está en alguna disciplina y toma su color", async () => {
  const { EJERCICIOS, GRUPOS, DISCIPLINAS } = await import("../js/ejercicios.js");
  for (const [id, d] of Object.entries(DISCIPLINAS)) {
    assert.ok(d.nombre && d.descripcion && /^#[0-9A-F]{6}$/i.test(d.color), `${id} incompleta`);
    for (const e of d.ejercicios) assert.ok(EJERCICIOS[e] || GRUPOS[e], `${id}: "${e}" no existe`);
  }
  for (const [id, e] of Object.entries(EJERCICIOS)) {
    assert.ok(DISCIPLINAS[e.disciplina], `${id} no está en ninguna disciplina`);
    assert.equal(e.color, DISCIPLINAS[e.disciplina].color);
    if (e.isometrico) assert.ok(e.tuPostura, `${id}: falta tuPostura`);
  }
});

test("los colores de las disciplinas se leen con texto oscuro (contraste 4,5 o más)", async () => {
  const { DISCIPLINAS } = await import("../js/ejercicios.js");
  const luz = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const TINTA = "#16212B"; // --tinta en css/estilos.css
  for (const [id, d] of Object.entries(DISCIPLINAS)) {
    const contraste = (luz(d.color) + 0.05) / (luz(TINTA) + 0.05);
    assert.ok(contraste >= 4.5, `${id}: contraste ${contraste.toFixed(1)}`);
  }
});
