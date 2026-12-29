// Las preguntas del perfil, la disciplina sugerida y la semana de ejemplo.

import { test } from "node:test";
import assert from "node:assert/strict";

import { PREGUNTAS, completo, sugerirDisciplina, armarSemana, hoyEnSemana } from "../js/perfil.js";
import { DISCIPLINAS } from "../js/ejercicios.js";

const base = { objetivo: "fuerza", edad: "18a44", experiencia: "aveces", lugar: "gimnasio", dias: 3 };

test("el perfil está completo solo con una respuesta válida por pregunta", () => {
  assert.equal(completo(base), true);
  assert.equal(completo({ ...base, dias: 9 }), false);
  assert.equal(completo({ objetivo: "fuerza" }), false);
  assert.equal(completo(null), false);
  assert.equal(PREGUNTAS.length, 6);
  assert.equal(completo({ ...base, gustos: ["yoga"] }), true); // los gustos no son obligatorios
});

test("la disciplina sugerida sigue el objetivo, la edad y el lugar", () => {
  assert.equal(sugerirDisciplina(base).id, "gym");
  assert.equal(sugerirDisciplina({ ...base, lugar: "casa" }).id, "calistenia");
  assert.equal(sugerirDisciplina({ ...base, objetivo: "flexibilidad" }).id, "yoga");
  assert.equal(sugerirDisciplina({ ...base, edad: "60a74" }).id, "movilidad");
  assert.equal(sugerirDisciplina({ ...base, objetivo: "activo", edad: "45a59" }).id, "movilidad");
  assert.equal(sugerirDisciplina({ ...base, objetivo: "moverme" }).id, "yoga");
  assert.equal(sugerirDisciplina({ ...base, objetivo: "activo" }).id, "calistenia");
  for (const q of PREGUNTAS[0].opciones) {
    const s = sugerirDisciplina({ ...base, objetivo: q.valor });
    assert.ok(DISCIPLINAS[s.id], `sin disciplina para ${q.valor}`);
    assert.ok(s.motivo.length > 10);
  }
  assert.equal(sugerirDisciplina({}), null);
});

test("la semana tiene tantos días como los elegidos y rota los ejercicios", () => {
  const lista = DISCIPLINAS.gym.ejercicios;
  for (let n = 1; n <= 6; n++) {
    const s = armarSemana({ ...base, dias: n }, "gym", lista);
    assert.equal(s.dias.length, n);
    assert.equal(new Set(s.dias.map((d) => d.dia)).size, n);
    for (const d of s.dias) assert.equal(d.ejercicios.length, 3);
  }
  const s = armarSemana(base, "gym", lista);
  assert.deepEqual(s.dias.map((d) => d.dia), [1, 3, 5]);
  assert.notDeepEqual(s.dias[0].ejercicios, s.dias[1].ejercicios);
  assert.match(s.dosis, /8 a 12/);
});

test("quien empieza o tiene 65 o más hace menos ejercicios y más livianos", () => {
  const mayor = armarSemana({ ...base, edad: "60a74" }, "movilidad", DISCIPLINAS.movilidad.ejercicios);
  assert.equal(mayor.dias[0].ejercicios.length, 2);
  assert.match(mayor.dosis, /10 a 15/);
  const nuevo = armarSemana({ ...base, experiencia: "empiezo", dias: 5 }, "calistenia", DISCIPLINAS.calistenia.ejercicios);
  assert.match(nuevo.consejo, /2 o 3 días/);
  const yoga = armarSemana({ ...base, edad: "60a74" }, "yoga", DISCIPLINAS.yoga.ejercicios);
  assert.match(yoga.dosis, /30 y 60 segundos/);
  assert.equal(yoga.consejo, "");
});

test("hoy en la semana: el día que toca o el próximo", () => {
  const s = armarSemana(base, "gym", DISCIPLINAS.gym.ejercicios); // lunes, miércoles, viernes
  assert.equal(hoyEnSemana(s, 3).hoy, true);
  assert.deepEqual([hoyEnSemana(s, 2).hoy, hoyEnSemana(s, 2).dia], [false, 3]);
  assert.equal(hoyEnSemana(s, 6).dia, 1); // el sábado, el próximo es el lunes
  assert.equal(hoyEnSemana(null), null);
});
