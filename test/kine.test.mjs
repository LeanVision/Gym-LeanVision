// El kine (js/kine.js), los rangos de edad nuevos, el consultorio y el recordatorio.

import { test } from "node:test";
import assert from "node:assert/strict";

import * as kine from "../js/kine.js";
import * as plan from "../js/plan.js";
import { migrar, esMayor, esMenor, PREGUNTAS, completo } from "../js/perfil.js";

const perfil = { objetivo: "fuerza", edad: "18a44", experiencia: "aveces", lugar: "gimnasio", dias: 4 };

test("el kine se dibuja con sus partes animadas", () => {
  const svg = kine.dibujo({ estado: "festeja" });
  assert.match(svg, /^<svg class="kine kine-festeja"/);
  for (const parte of ["kine-todo", "kine-ojos", "kine-pulgar", "kine-silbato"]) assert.ok(svg.includes(parte), parte);
});

test("el consejo festeja cuando ya hizo todo lo de hoy", () => {
  const c = kine.consejo({ perfil, dia: { hoy: true }, hechos: 4, total: 4 });
  assert.equal(c.estado, "festeja");
});

test("en un día de descanso, el consejo es descansar", () => {
  assert.match(kine.consejo({ perfil, dia: { hoy: false } }).texto, /descansás/);
});

test("el consejo es siempre el mismo durante el día y cambia de un día a otro", () => {
  const a = kine.consejo({ perfil, dia: { hoy: true }, hoy: new Date(2026, 11, 29, 8) });
  const b = kine.consejo({ perfil, dia: { hoy: true }, hoy: new Date(2026, 11, 29, 21) });
  const c = kine.consejo({ perfil, dia: { hoy: true }, hoy: new Date(2026, 11, 30, 8) });
  assert.equal(a.texto, b.texto);
  assert.notEqual(a.texto, c.texto);
});

test("los rangos de edad no se pisan y los perfiles viejos se pasan a los nuevos", () => {
  const edades = PREGUNTAS.find((q) => q.id === "edad").opciones.map((o) => o.valor);
  assert.deepEqual(edades, ["menos18", "18a44", "45a59", "60a74", "75a89", "90mas"]);
  assert.equal(migrar({ ...perfil, edad: "65mas" }).edad, "60a74");
  assert.equal(migrar({ ...perfil, edad: "30a49" }).edad, "18a44");
  assert.ok(completo(migrar({ ...perfil, edad: "50a64" })));
  assert.ok(esMayor({ edad: "90mas" }) && !esMayor({ edad: "45a59" }));
  assert.ok(esMenor({ edad: "menos18" }));
});

test("en el consultorio se suponen mancuernas", () => {
  assert.deepEqual(plan.preferencias({ ...perfil, lugar: "consultorio" }).equipo, ["mancuernas"]);
});

test("el recordatorio se repite los días que entrena, desde el próximo", () => {
  const semana = plan.armarSemanaMixta(perfil, plan.preferencias(perfil)); // lunes, martes, jueves, viernes
  const ics = plan.recordatorio(semana, { hora: "07:30", hoy: new Date(2026, 11, 29, 9) }); // martes 9 h
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,TH,FR/);
  assert.match(ics, /DTSTART:20261231T073000/); // el martes ya pasó la hora: el jueves
  assert.match(ics, /TRIGGER:-PT10M/);
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.equal(plan.recordatorio(null), null);
});
