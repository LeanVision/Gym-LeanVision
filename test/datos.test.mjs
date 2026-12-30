// Datos anónimos: solo con permiso, nunca el video, y se pueden borrar.

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

const guardado = new Map();
globalThis.localStorage = {
  getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
  setItem: (k, v) => guardado.set(k, String(v)),
  removeItem: (k) => guardado.delete(k),
};
let pedidos = [];
let responder = true;
globalThis.fetch = async (url, op) => {
  pedidos.push({ url, op, fila: JSON.parse(op.body) });
  if (!responder) throw new Error("sin conexión");
  return { ok: true };
};

const datos = await import("../js/datos.js");

beforeEach(() => { guardado.clear(); pedidos = []; responder = true; });

test("sin permiso no se manda nada", async () => {
  assert.equal(datos.permiso(), null);
  assert.equal(await datos.registrar("abrir"), false);
  datos.decidir(false);
  assert.equal(await datos.registrar("perfil", { objetivo: "fuerza" }), false);
  assert.equal(pedidos.length, 0);
});

test("con permiso se manda a mb_eventos con un número al azar, sin leer", async () => {
  datos.decidir(true);
  assert.equal(await datos.registrar("perfil", { objetivo: "fuerza" }), true);
  const [p] = pedidos;
  assert.match(p.url, /\/rest\/v1\/mb_eventos$/);
  assert.equal(p.op.method, "POST");
  assert.equal(p.op.headers.Prefer, "return=minimal");
  assert.match(p.fila.usuario, /^[0-9a-f-]{36}$/);
  assert.equal(p.fila.tipo, "perfil");
  assert.deepEqual(p.fila.datos, { objetivo: "fuerza" });
  // El mismo número en el próximo evento.
  await datos.registrar("abrir");
  assert.equal(pedidos[1].fila.usuario, p.fila.usuario);
});

test("el perfil manda solo las respuestas conocidas", () => {
  const d = datos.datosPerfil({ objetivo: "fuerza", edad: "18a44", experiencia: "aveces", lugar: "casa", dias: 3, otra: "x" }, "calistenia");
  assert.deepEqual(d, { objetivo: "fuerza", edad: "18a44", experiencia: "aveces", lugar: "casa", dias: 3, disciplina: "calistenia" });
});

test("el análisis manda solo el resumen, nunca poses ni cuadros", () => {
  const analisis = {
    repeticiones: [{}, {}, {}], puntaje: 78, avisos: [],
    principales: [{ tipo: "rodillas", veces: 2 }, { tipo: "espalda", veces: 1 }, { tipo: "talones", veces: 1 }, { tipo: "profundidad", veces: 1 }],
  };
  const d = datos.datosAnalisis({ ejercicio: "sentadilla", disciplina: "gym", analisis, vista: { desde3d: true }, toma: { ok: true } });
  assert.deepEqual(d, { ejercicio: "sentadilla", disciplina: "gym", reps: 3, puntaje: 78, errores: ["rodillas", "espalda", "talones"], modo: "3d", toma_ok: true });
  assert.ok(JSON.stringify(d).length < 300);
});

test("la apertura se manda una vez por día", async () => {
  datos.decidir(true);
  const hoy = new Date("2026-12-28T12:00:00Z");
  assert.equal(await datos.registrarApertura(hoy), true);
  assert.equal(await datos.registrarApertura(hoy), false);
  assert.equal(await datos.registrarApertura(new Date("2026-12-29T12:00:00Z")), true);
  assert.equal(pedidos.length, 2);
});

test("el email se valida y se guarda en mb_contactos", async () => {
  assert.equal(datos.emailValido("ana@ejemplo.com"), true);
  assert.equal(datos.emailValido("ana@ejemplo"), false);
  assert.equal(datos.emailValido("ana ejemplo.com"), false);
  assert.equal(await datos.guardarEmail("nada"), false);
  assert.equal(pedidos.length, 0);
  assert.equal(await datos.guardarEmail("  Ana@Ejemplo.com "), true);
  assert.match(pedidos[0].url, /mb_contactos$/);
  assert.equal(pedidos[0].fila.email, "ana@ejemplo.com");
  assert.equal(datos.emailGuardado(), "ana@ejemplo.com");
});

test("borrar lo compartido pide la baja, deja de compartir y cambia el número", async () => {
  datos.decidir(true);
  const antes = datos.usuario();
  await datos.guardarEmail("ana@ejemplo.com");
  assert.equal(await datos.borrarCompartido(), true);
  const baja = pedidos.at(-1);
  assert.match(baja.url, /mb_bajas$/);
  assert.deepEqual(baja.fila, { usuario: antes });
  assert.equal(datos.permiso(), "no");
  assert.equal(datos.emailGuardado(), null);
  assert.notEqual(datos.usuario(), antes);
});

test("sin conexión la app sigue: nada se rompe y no se marca como borrado", async () => {
  datos.decidir(true);
  responder = false;
  assert.equal(await datos.registrar("abrir"), false);
  assert.equal(await datos.borrarCompartido(), false);
  assert.equal(datos.permiso(), "si");
});

test("la plataforma sale del navegador", () => {
  assert.equal(datos.plataforma("Mozilla/5.0 (Linux; Android 14)"), "android");
  assert.equal(datos.plataforma("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)"), "ios");
  assert.equal(datos.plataforma("Mozilla/5.0 (Windows NT 10.0)"), "otro");
});

test("con menos de 18 no se manda nada aunque haya permiso", async () => {
  datos.decidir(true);
  datos.marcarMenor(true);
  assert.equal(await datos.registrar("abrir"), false);
  assert.equal(await datos.guardarEmail("a@b.co"), false);
  datos.marcarMenor(false);
});

test("1.37: sin señal el evento queda guardado y sale cuando vuelve", async () => {
  datos.decidir(true);
  responder = false;
  assert.equal(await datos.registrar("analisis", { ejercicio: "sentadilla" }, new Date("2026-12-30T10:00:00Z")), false);
  assert.equal(datos.pendientes().length, 1);
  assert.equal(datos.pendientes()[0].datos.hora_original, "2026-12-30T10:00:00.000Z");
  responder = true;
  pedidos = [];
  assert.equal(await datos.registrar("abrir"), true);
  assert.deepEqual(pedidos.map((p) => p.fila.tipo), ["abrir", "analisis"]);
  assert.equal(datos.pendientes().length, 0);
});

test("1.37: lo guardado sin señal se descarta si deja de compartir o borra", async () => {
  datos.decidir(true);
  responder = false;
  await datos.registrar("abrir");
  datos.decidir(false);
  assert.equal(datos.pendientes().length, 0);
  datos.decidir(true);
  await datos.registrar("abrir");
  responder = true;
  await datos.borrarCompartido();
  assert.equal(datos.pendientes().length, 0);
  datos.decidir(true);
  responder = false;
  await datos.registrar("abrir");
  datos.marcarMenor(true);
  assert.equal(datos.pendientes().length, 0);
  datos.marcarMenor(false);
});

test("1.37: se guardan como mucho los últimos 50", async () => {
  datos.decidir(true);
  responder = false;
  for (let i = 0; i < datos.MAX_PENDIENTES + 5; i += 1) await datos.registrar("analisis", { n: i });
  const lista = datos.pendientes();
  assert.equal(lista.length, datos.MAX_PENDIENTES);
  assert.equal(lista[0].datos.n, 5);
});
