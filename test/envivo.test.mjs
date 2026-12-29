import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos } from "../js/geometria.js";
import { analizarSentadilla, PROBLEMAS } from "../js/sentadilla.js";
import { crearSeguimiento, frase, elegirVoz, EN_VIVO } from "../js/envivo.js";
import { sentadillas } from "./esqueletos.mjs";

const BUENA = { rodilla: 115, tibia: 25, tronco: 35 };
const CORTA = { rodilla: 60, tibia: 10, tronco: 20 };

// Como en la app, pero con esqueletos sintéticos: `landmarks` solo marca si
// se ve a alguien y el análisis usa el esqueleto `p` del cuadro.
const analizar = (poses) => analizarSentadilla(poses.map((x) => ({ t: x.t, a: x.landmarks ? angulos(x.p, "der") : null })));
const enVivo = (serie) => serie.map(({ t, p }) => ({ t, p, landmarks: true }));

function pasar(seguimiento, poses) {
  const eventos = [];
  for (const pose of poses) {
    for (const e of seguimiento.agregar(pose)) eventos.push({ ...e, t: pose.t });
  }
  return eventos;
}

test("en vivo: dice que te ve y cuenta cada repetición una sola vez, en orden", () => {
  const s = crearSeguimiento({ analizar, problemas: PROBLEMAS });
  const eventos = pasar(s, enVivo(sentadillas([{ fondo: BUENA }, { fondo: BUENA }, { fondo: BUENA }], { pausa: 1.5 })));
  assert.equal(eventos[0].tipo, "teVeo");
  const reps = eventos.filter((e) => e.tipo === "rep");
  assert.deepEqual(reps.map((e) => e.numero), [1, 2, 3]);
  assert.ok(reps.every((e) => e.problema === null));
  assert.equal(s.repeticiones, 3);
  // Lo mismo que el análisis del video entero.
  assert.equal(analizar(s.poses).repeticiones.length, 3);
});

test("en vivo: la repetición se anuncia poco después de terminarla, no al final de la serie", () => {
  const s = crearSeguimiento({ analizar, problemas: PROBLEMAS });
  const poses = enVivo(sentadillas([{ fondo: BUENA }, { fondo: BUENA }], { pausa: 1.5 }));
  const eventos = pasar(s, poses);
  const primera = eventos.find((e) => e.tipo === "rep" && e.numero === 1);
  const analisis = analizar(poses);
  const fin = analisis.repeticiones[0].tFin;
  assert.ok(primera.t >= fin + EN_VIVO.esperaCierre - 0.01, `${primera.t} antes de ${fin}`);
  assert.ok(primera.t <= fin + EN_VIVO.esperaCierre + EN_VIVO.cadaSegundos + 0.1, `${primera.t} muy tarde`);
  assert.ok(primera.t < poses.at(-1).t - 1, "se anunció recién al final");
});

test("en vivo: dice qué corregir en la repetición que lo tiene", () => {
  const s = crearSeguimiento({ analizar, problemas: PROBLEMAS });
  const eventos = pasar(s, enVivo(sentadillas([{ fondo: BUENA }, { fondo: CORTA }], { pausa: 1.5 })));
  const reps = eventos.filter((e) => e.tipo === "rep");
  assert.deepEqual(reps.map((e) => e.problema), [null, PROBLEMAS.profundidad.titulo]);
  assert.equal(frase(reps[1]), `2. ${PROBLEMAS.profundidad.titulo}.`);
  assert.equal(frase(reps[0]), "1. Bien.");
});

test("en vivo: avisa una vez si te salís del cuadro, y vuelve a avisar si te ve de nuevo y te perdés", () => {
  const s = crearSeguimiento({ analizar, problemas: PROBLEMAS });
  const fps = 15;
  const poses = [];
  const tramo = (segundos, visto) => {
    const desde = poses.length ? poses.at(-1).t + 1 / fps : 0;
    for (let i = 0; i < segundos * fps; i++) poses.push({ t: desde + i / fps, landmarks: visto ? true : null, p: null });
  };
  tramo(1.5, true); tramo(3, false); tramo(1.5, true); tramo(3, false);
  const fake = crearSeguimiento({ analizar: () => ({ repeticiones: [] }) });
  const tipos = pasar(fake, poses).map((e) => e.tipo);
  assert.deepEqual(tipos, ["teVeo", "perdido", "perdido"]);
  // Sin haberte visto nunca, no dice que te perdió.
  assert.deepEqual(pasar(s, poses.slice(0, 1).map((p) => ({ ...p, landmarks: null }))), []);
});

test("en vivo: no analiza antes de verte, ni en cada cuadro", () => {
  let llamadas = 0;
  const s = crearSeguimiento({ analizar: () => { llamadas++; return { repeticiones: [] }; } });
  for (let i = 0; i < 60; i++) s.agregar({ t: i / 20, landmarks: true }); // 3 s a 20 cuadros por segundo
  // Te ve desde el segundo 1: quedan 2 s, un análisis cada 0,4 s.
  assert.ok(llamadas >= 4 && llamadas <= 7, `${llamadas} análisis`);
});

test("en vivo, posturas: avisa al llegar, cada 10 segundos y cuando cambia lo que hay que corregir", () => {
  const problemas = { cola: { titulo: "La cola lejos de los talones" } };
  // Análisis falso: en postura desde el segundo 2; entre 14 y 18 s, con la cola alta.
  const analizarPostura = (poses) => {
    const t = poses.at(-1).t;
    if (t < 2) return { repeticiones: [], segundos: 0 };
    const problema = t >= 14 && t < 18 ? [{ tipo: "cola" }] : [];
    return { repeticiones: [{ problemas: problema }], segundos: t - 2 };
  };
  const s = crearSeguimiento({ analizar: analizarPostura, problemas, isometrico: true });
  const poses = [];
  for (let i = 0; i <= 30 * 10; i++) poses.push({ t: i / 10, landmarks: true });
  const posturas = pasar(s, poses).filter((e) => e.tipo === "postura");
  assert.equal(posturas[0].inicio, true);
  assert.equal(frase(posturas[0]), "Ahí está. Sostené.");
  const textos = posturas.slice(1).map(frase);
  assert.ok(textos.includes("10 segundos."), textos.join(" | "));
  assert.ok(textos.some((x) => x.endsWith("La cola lejos de los talones.")), textos.join(" | "));
  assert.ok(textos.includes("20 segundos."), textos.join(" | "));
  // Al corregir, lo dice una vez (sin el problema) y no repite el tiempo.
  assert.equal(textos.filter((x) => x === "10 segundos.").length, 1);
});

test("en vivo: elige la voz en castellano de Argentina si está", () => {
  const voces = [{ lang: "en-US" }, { lang: "es-ES", name: "España" }, { lang: "es-AR", name: "Argentina" }, { lang: "es-MX" }];
  assert.equal(elegirVoz(voces).name, "Argentina");
  assert.equal(elegirVoz([{ lang: "es_ES", name: "e" }]).name, "e");
  assert.equal(elegirVoz([{ lang: "en-GB" }]), null);
  assert.equal(frase({ tipo: "teVeo" }), "Te veo. Arrancá cuando quieras.");
});
