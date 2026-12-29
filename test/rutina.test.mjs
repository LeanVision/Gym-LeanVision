// 1.27: los gustos, la rutina que cambia, los ejercicios de más y el progreso.

import { test } from "node:test";
import assert from "node:assert/strict";

import * as plan from "../js/plan.js";
import * as progreso from "../js/progreso.js";
import { sugerirDisciplina, gustosDe, PREGUNTAS } from "../js/perfil.js";

const perfil = { objetivo: "fuerza", edad: "18a44", experiencia: "aveces", lugar: "gimnasio", dias: 3 };

test("los gustos se preguntan antes del lugar y aceptan varias respuestas", () => {
  const ids = PREGUNTAS.map((q) => q.id);
  assert.ok(ids.indexOf("gustos") < ids.indexOf("lugar"));
  assert.ok(PREGUNTAS.find((q) => q.id === "gustos").varias);
});

test("la recomendación sale de lo que le gusta", () => {
  assert.equal(sugerirDisciplina(perfil).id, "gym");
  assert.equal(sugerirDisciplina({ ...perfil, gustos: ["gym", "yoga"] }).id, "gym");
  assert.equal(sugerirDisciplina({ ...perfil, gustos: ["yoga", "calistenia"] }).id, "calistenia");
  assert.equal(sugerirDisciplina({ ...perfil, objetivo: "flexibilidad", gustos: ["movilidad"] }).id, "movilidad");
  // "No sé" deja la recomendación por las respuestas.
  assert.equal(sugerirDisciplina({ ...perfil, gustos: ["nose"] }).id, "gym");
  assert.deepEqual(gustosDe({ gustos: ["nose", "yoga", "otra"] }), ["yoga"]);
});

test("la mezcla de la semana usa los gustos, con la recomendada primero", () => {
  assert.deepEqual(plan.combinarPorDefecto({ ...perfil, gustos: ["yoga", "gym"] }), ["gym", "yoga"]);
  // Desde los 60 se suma movilidad.
  const mayor = { ...perfil, edad: "60a74", gustos: ["yoga"] };
  assert.ok(plan.combinarPorDefecto(mayor).includes("movilidad"));
});

test("cambiar la rutina da otros ejercicios con la misma mezcla", () => {
  const a = plan.armarSemanaMixta(perfil, plan.preferencias(perfil, {}));
  const b = plan.armarSemanaMixta(perfil, plan.preferencias(perfil, { variante: 1 }));
  assert.deepEqual(a.dias.map((d) => d.disciplinas), b.dias.map((d) => d.disciplinas));
  assert.notDeepEqual(a.dias[0].ejercicios.map((x) => x.clave), b.dias[0].ejercicios.map((x) => x.clave));
});

test("después de 4 semanas con la misma rutina, se propone cambiarla", () => {
  const hoy = new Date(2027, 0, 30);
  assert.equal(plan.proponerCambio({ desde: new Date(2027, 0, 10).toISOString() }, hoy), false);
  assert.equal(plan.proponerCambio({ desde: new Date(2026, 11, 29).toISOString() }, hoy), true);
  assert.equal(plan.proponerCambio({ desde: null }, hoy), false);
});

test("los ejercicios de más no repiten los del día y respetan los cuidados", () => {
  const prefs = plan.preferencias(perfil, { cuidados: ["rodilla"] });
  const dia = plan.armarSemanaMixta(perfil, prefs).dias[0];
  const mas = plan.extras(perfil, prefs, dia, 2);
  assert.equal(mas.length, 2);
  for (const x of mas) {
    assert.ok(!dia.ejercicios.some((y) => y.clave === x.clave));
    assert.notEqual(x.clave, "estocadas");
    assert.ok(x.extra);
  }
});

test("el progreso compara el primer puntaje con el último", () => {
  const sesiones = [ // de la más nueva a la más vieja
    { ejercicio: "sentadilla", puntaje: 82, fecha: "2027-01-20T10:00:00Z" },
    { ejercicio: "curl", puntaje: 70, fecha: "2027-01-18T10:00:00Z" },
    { ejercicio: "sentadilla", puntaje: 60, fecha: "2027-01-02T10:00:00Z" },
  ];
  const m = progreso.mejoras(sesiones);
  assert.equal(m.length, 1);
  assert.deepEqual([m[0].ejercicio, m[0].primera, m[0].ultima, m[0].cambio], ["sentadilla", 60, 82, 22]);
});

test("los logros se alcanzan con semanas distintas de entrenamiento", () => {
  assert.equal(progreso.logros([]).proximo.id, "primera");
  const dos = [{ fecha: "2027-01-12T10:00:00Z" }, { fecha: "2027-01-05T10:00:00Z" }];
  const l = progreso.logros(dos);
  assert.equal(l.semanas, 2);
  assert.ok(l.lista.find((x) => x.id === "tecnica").logrado);
  assert.equal(l.proximo.id, "fuerza");
  assert.equal(l.faltan, 4);
});

test("los ejercicios de más evitan los que ya eligió o hizo hoy", () => {
  const prefs = plan.preferencias(perfil, {});
  const dia = plan.armarSemanaMixta(perfil, prefs).dias[0];
  const primeros = plan.extras(perfil, prefs, dia, 2);
  const otros = plan.extras(perfil, prefs, dia, 2, primeros.map((x) => x.clave));
  for (const x of otros) assert.ok(!primeros.some((y) => y.clave === x.clave));
  const item = plan.itemExtra(perfil, primeros[0].clave, dia);
  assert.deepEqual(item, primeros[0]);
});
