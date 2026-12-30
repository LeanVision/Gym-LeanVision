// La semana combinada, los cuidados, el equipo y la racha (js/plan.js).

import { test } from "node:test";
import assert from "node:assert/strict";

import * as plan from "../js/plan.js";

const perfil = { objetivo: "fuerza", edad: "18a44", experiencia: "aveces", lugar: "gimnasio", dias: 4 };

test("por defecto combina la disciplina sugerida con movilidad", () => {
  assert.deepEqual(plan.combinarPorDefecto(perfil), ["gym", "movilidad"]);
  assert.deepEqual(plan.combinarPorDefecto({ ...perfil, objetivo: "flexibilidad" }), ["yoga", "movilidad"]);
  assert.deepEqual(plan.combinarPorDefecto({ ...perfil, edad: "60a74", objetivo: "activo" }), ["movilidad", "yoga"]);
});

test("en el gimnasio se supone todo el equipo; en casa, solo el cuerpo", () => {
  assert.deepEqual(plan.preferencias(perfil).equipo, ["barra", "mancuernas", "dominadas"]);
  assert.deepEqual(plan.preferencias({ ...perfil, lugar: "casa" }).equipo, []);
  assert.deepEqual(plan.preferencias(perfil, { equipo: [] }).equipo, []);
});

test("las preferencias guardadas descartan valores que no existen", () => {
  const p = plan.preferencias(perfil, { combinar: ["gym", "natacion"], cuidados: ["rodilla", "codo"] });
  assert.deepEqual(p.combinar, ["gym"]);
  assert.deepEqual(p.cuidados, ["rodilla"]);
});

test("cada día mezcla fuerza con movilidad o yoga para terminar", () => {
  const semana = plan.armarSemanaMixta(perfil, plan.preferencias(perfil, { combinar: ["gym", "movilidad", "yoga"] }));
  assert.equal(semana.dias.length, 4);
  for (const d of semana.dias) {
    assert.equal(d.ejercicios.length, 4);
    assert.equal(d.ejercicios[0].disciplina, "gym");
    assert.ok(["movilidad", "yoga"].includes(d.ejercicios.at(-1).disciplina));
    assert.match(d.titulo, /^Gym \+ (Movilidad|Yoga)$/);
    assert.ok(d.minutos >= 20 && d.minutos <= 45, `${d.minutos} minutos`);
  }
  // Movilidad y yoga se turnan.
  assert.deepEqual(semana.dias.map((d) => d.ejercicios.at(-1).disciplina), ["movilidad", "yoga", "movilidad", "yoga"]);
});

test("Gym y Calistenia juntos se turnan los días", () => {
  const semana = plan.armarSemanaMixta(perfil, plan.preferencias(perfil, { combinar: ["gym", "calistenia"] }));
  assert.deepEqual(semana.dias.map((d) => d.disciplinas[0]), ["gym", "calistenia", "gym", "calistenia"]);
  assert.ok(semana.dias.every((d) => d.disciplinas.length === 1));
});

test("solo movilidad y yoga: cada día una de base y la otra para terminar", () => {
  const p = { ...perfil, edad: "60a74", objetivo: "activo", dias: 2 };
  const semana = plan.armarSemanaMixta(p, plan.preferencias(p));
  assert.deepEqual(semana.dias.map((d) => d.disciplinas), [["movilidad", "yoga"], ["yoga", "movilidad"]]);
  assert.equal(semana.dias[0].ejercicios.length, 3); // 2 de base (65 o más) y 1 para terminar
  assert.equal(semana.dias[1].ejercicios[0].cuanto, "2 × 45 s");
});

test("los cuidados dejan afuera los ejercicios que cargan esa zona", () => {
  const prefs = plan.preferencias(perfil, { combinar: ["gym", "calistenia"], cuidados: ["rodilla", "hombro", "espalda"] });
  const semana = plan.armarSemanaMixta(perfil, prefs);
  const claves = semana.dias.flatMap((d) => d.ejercicios.map((x) => x.clave));
  for (const fuera of ["estocadas", "pressMilitar", "dominadas", "fondos", "pesoMuerto"]) assert.ok(!claves.includes(fuera), fuera);
  assert.equal(semana.avisos.length, 3);
});

test("sin equipo, del Gym solo van ejercicios sin pesas", () => {
  const p = { ...perfil, lugar: "casa" };
  const semana = plan.armarSemanaMixta(p, plan.preferencias(p, { combinar: ["gym"] }));
  const claves = new Set(semana.dias.flatMap((d) => d.ejercicios.map((x) => x.clave)));
  assert.deepEqual([...claves].sort(), ["estocadas", "sentadilla", "zancadaAtras"]);
  assert.ok(semana.avisos.some((a) => a.includes("sin pesas")));
  assert.equal(plan.permitido("dominadas", { cuidados: [], equipo: ["dominadas"] }), true);
  assert.equal(plan.permitido("dominadas", { cuidados: [], equipo: ["barra"] }), false);
});

test("quien empieza hace 2 series de 12; quien entrena seguido, 3 de 10", () => {
  const empieza = { ...perfil, experiencia: "empiezo" };
  assert.equal(plan.armarSemanaMixta(empieza, plan.preferencias(empieza)).dias[0].ejercicios[0].cuanto, "2 × 12");
  assert.equal(plan.armarSemanaMixta(perfil, plan.preferencias(perfil)).dias[0].ejercicios[0].cuanto, "3 × 10");
});

test("la mezcla cuenta los ejercicios de cada disciplina", () => {
  const semana = plan.armarSemanaMixta(perfil, plan.preferencias(perfil));
  assert.deepEqual(plan.mezcla(semana), { gym: 12, movilidad: 4 });
});

test("hoy, o el próximo día que toca (aunque sea la semana que viene)", () => {
  const semana = plan.armarSemanaMixta(perfil, plan.preferencias(perfil)); // lunes, martes, jueves y viernes
  assert.equal(plan.diaDe(semana, 1).hoy, true);
  assert.deepEqual([plan.diaDe(semana, 3).hoy, plan.diaDe(semana, 3).dia], [false, 4]);
  assert.equal(plan.diaDe(semana, 6).dia, 1);
  assert.equal(plan.diaDe(null), null);
});

test("la racha cuenta semanas seguidas con al menos una sesión", () => {
  const hoy = new Date(2026, 11, 30, 12); // miércoles
  const fechas = [new Date(2026, 11, 29), new Date(2026, 11, 22), new Date(2026, 11, 16), new Date(2026, 10, 30)].map((d) => d.toISOString());
  assert.equal(plan.semanasSeguidas(fechas, hoy), 3);
  // Si esta semana todavía no entrenó, la racha sigue desde la anterior.
  assert.equal(plan.semanasSeguidas(fechas.slice(1), hoy), 2);
  assert.equal(plan.semanasSeguidas([], hoy), 0);
});

test("los días entrenados son los de esta semana, de lunes a domingo", () => {
  const hoy = new Date(2027, 0, 1, 12); // viernes
  const fechas = [new Date(2026, 11, 28, 9), new Date(2026, 11, 30, 20), new Date(2026, 11, 27, 10)].map((d) => d.toISOString());
  assert.deepEqual([...plan.diasEntrenados(fechas, hoy)].sort(), [1, 3]);
});

test("un ejercicio con variantes cuenta como hecho con cualquiera de ellas", () => {
  const hoy = new Date(2026, 11, 28, 18);
  const sesiones = [{ ejercicio: "remoBarra", fecha: new Date(2026, 11, 28, 9).toISOString() }];
  assert.equal(plan.hechoHoy(sesiones, "remo", hoy), true);
  assert.equal(plan.hechoHoy(sesiones, "sentadilla", hoy), false);
  assert.equal(plan.hechoHoy(sesiones, "remo", new Date(2026, 11, 29, 9)), false);
});
