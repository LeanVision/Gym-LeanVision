// El kine (js/kine.js), los rangos de edad nuevos, el consultorio y el recordatorio.

import { test } from "node:test";
import assert from "node:assert/strict";

import * as kine from "../js/kine.js";
import * as plan from "../js/plan.js";
import { migrar, esMayor, esMenor, PREGUNTAS, completo } from "../js/perfil.js";

const perfil = { objetivo: "fuerza", edad: "18a44", experiencia: "aveces", lugar: "gimnasio", dias: 4 };

test("el kine se dibuja con sus partes animadas", () => {
  const svg = kine.dibujo({ estado: "festeja" });
  assert.match(svg, /^<svg class="kine kine-festeja[ "]/);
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

// 1.28: el kine más animado y en más pantallas.
test("el kine tiene boca, cejas, guiño, puntitos y papelitos para animar", () => {
  const svg = kine.dibujo({ estado: "piensa", habla: true });
  assert.match(svg, /^<svg class="kine kine-piensa kine-habla kine-entra"/);
  for (const parte of ["kine-boca-g", "kine-cejas", "kine-mirada", "kine-ojo-der", "kine-puntos", "kine-confeti"]) assert.ok(svg.includes(parte), parte);
  assert.match(kine.dibujo({ entra: false }), /^<svg class="kine"/);
});

test("el kine dice algo en cada pregunta del perfil", async () => {
  const { PREGUNTAS } = await import("../js/perfil.js");
  for (const q of PREGUNTAS) assert.ok(kine.EN_PREGUNTA[q.id], q.id);
});

test("al tocarlo, el kine da otro consejo distinto del del día", () => {
  const hoy = new Date(2026, 11, 29, 9);
  const delDia = kine.consejo({ perfil, dia: { hoy: true }, hoy }).texto;
  assert.notEqual(kine.otroConsejo({ perfil, n: 1, hoy }), delDia);
  assert.notEqual(kine.otroConsejo({ perfil, n: 1, hoy }), kine.otroConsejo({ perfil, n: 2, hoy }));
});

test("el kine comenta la semana", () => {
  assert.equal(kine.sobreLaSemana({ dias: 0, hechos: 0 }), null);
  assert.match(kine.sobreLaSemana({ dias: 3, hechos: 0 }).texto, /3 días/);
  assert.match(kine.sobreLaSemana({ dias: 3, hechos: 1 }).texto, /Vas 1 de 3/);
  assert.equal(kine.sobreLaSemana({ dias: 3, hechos: 3 }).estado, "festeja");
});

test("el kine reacciona al resultado", () => {
  assert.equal(kine.sobreElResultado({ repeticiones: 0 }).estado, "piensa");
  assert.equal(kine.sobreElResultado({ puntaje: 70, repeticiones: 5, conErrores: 2, record: true }).estado, "festeja");
  assert.equal(kine.sobreElResultado({ puntaje: 95, repeticiones: 5, conErrores: 0 }).estado, "festeja");
  assert.match(kine.sobreElResultado({ puntaje: 85, repeticiones: 5, conErrores: 1, problema: "Rodillas hacia adentro" }).texto, /«Rodillas hacia adentro»/);
  assert.equal(kine.sobreElResultado({ puntaje: 60, repeticiones: 5, conErrores: 3 }).estado, "saluda");
});

test("consejos para filmar, mientras analiza y el festejo del día", () => {
  assert.ok(kine.paraFilmar({ ejercicio: "sentadilla" }).length > 10);
  assert.ok(kine.MIENTRAS_ANALIZA.length >= 3);
  assert.match(kine.festejoDelDia({ ejercicios: 1 }), /el ejercicio de hoy/);
  assert.match(kine.festejoDelDia({ ejercicios: 4, semanaCompleta: true }), /los 4 ejercicios de hoy y completaste la semana/);
});

test("1.29: el kine tiene bigote y presenta la app", () => {
  const svg = kine.dibujo();
  assert.match(svg, /class="kine-bigote"/);
  assert.equal(kine.PRESENTACION.length, 4);
  for (const p of kine.PRESENTACION) {
    assert.ok(p.titulo && p.texto);
    assert.ok(kine.ESTADOS.includes(p.estado), p.estado);
  }
  assert.match(kine.PRESENTACION.at(-1).texto, /conocerte/);
});

test("1.30: el recorrido señala Hoy y acompaña el primer ejercicio", () => {
  const pasos = kine.recorrido({ nombre: "Sofi", recomendada: "Calistenia", motivo: "Te interesa Calistenia.", ejercicio: "Sentadilla" });
  assert.equal(pasos[0].objetivo, "#encabezado");
  assert.match(pasos[0].texto, /Sofi/);
  assert.match(pasos[1].titulo, /Calistenia/);
  const tocar = pasos.filter((p) => p.tocar);
  assert.equal(tocar.length, 1);
  assert.match(tocar[0].texto, /Sentadilla/);
  assert.equal(pasos.at(-1).objetivo, ".grabar");
  assert.equal(pasos.at(-1).pantalla, "tutorial");
  for (const p of pasos) assert.ok(kine.ESTADOS.includes(p.estado));
  // Sin un ejercicio para abrir, termina en Hoy y no pide tocar nada.
  const corto = kine.recorrido({});
  assert.ok(corto.every((p) => p.pantalla === "inicio" && !p.tocar));
  assert.doesNotMatch(corto[0].texto, /Hola/);
});
