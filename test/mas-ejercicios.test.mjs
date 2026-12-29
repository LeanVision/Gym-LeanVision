// Los ocho ejercicios de la 1.32 (sentadilla goblet, peso muerto rumano,
// sentadilla búlgara, fondos en banco, estirar y doblar la rodilla, postura
// del niño y puente de yoga), con esqueletos sintéticos de perfil.

import { test } from "node:test";
import assert from "node:assert/strict";

import { angulos } from "../js/geometria.js";
import { analizarRumano } from "../js/peso-muerto-rumano.js";
import { bulgara, analizarEstocadas } from "../js/estocadas.js";
import { banco } from "../js/fondos.js";
import { extensionRodilla, flexionRodilla } from "../js/movilidad.js";
import { nino, puente } from "../js/yoga.js";
import { analizarSentadilla } from "../js/sentadilla.js";
import { EJERCICIOS, DISCIPLINAS } from "../js/ejercicios.js";
import { CUIDADOS, permitido } from "../js/plan.js";
import { serieEstocadas, hipThrust } from "./esqueletos.mjs";

const tipos = (r) => r.repeticiones.map((rep) => rep.problemas.map((p) => p.tipo));
const rad = (g) => (g * Math.PI) / 180;
const dir = (g) => ({ x: Math.cos(rad(g)), y: -Math.sin(rad(g)) }); // 0 = +x, 90 = arriba
const mas = (p, v, l) => ({ x: p.x + v.x * l, y: p.y + v.y * l });

/** Puntos con visibilidad, mirando a la derecha o espejados. */
function cuerpo(puntos, miraDerecha = true) {
  const p = {};
  for (const [n, q] of Object.entries(puntos)) p[n] = { x: miraDerecha ? q.x : 1000 - q.x, y: q.y, v: q.v ?? 0.9 };
  return p;
}

/** [[postura, segundos]] → cuadros, interpolando los números entre posturas. */
function serie(construir, claves, fps = 15) {
  const posturas = [];
  let anterior = claves[0][0];
  for (const [postura, segundos] of claves) {
    const n = Math.round(segundos * fps);
    for (let i = 1; i <= n; i++) {
      const r = {};
      for (const k of Object.keys(postura)) r[k] = (anterior[k] ?? postura[k]) + (postura[k] - (anterior[k] ?? postura[k])) * (i / n);
      posturas.push(r);
    }
    anterior = postura;
  }
  return posturas.map((postura, i) => ({ t: i / fps, a: angulos(construir(postura), "der") }));
}
const quieto = (construir, postura, segundos = 20, fps = 15) =>
  Array.from({ length: segundos * fps }, (_, i) => ({ t: i / fps, a: angulos(construir(postura), "der") }));
/** Reps de ida y vuelta: baja en `ida` s, se queda, vuelve en `vuelta` s. */
const reps = (arriba, abajo, n = 4, { ida = 1, vuelta = 1, pausa = 0.4 } = {}) => {
  const claves = [[arriba, 1]];
  for (let i = 0; i < n; i++) claves.push([abajo, ida], [abajo, 0.3], [arriba, vuelta], [arriba, pausa]);
  return claves;
};

test("los ocho están en el catálogo y en su disciplina", () => {
  const nuevos = {
    gym: ["sentadillaGoblet", "pesoMuertoRumano"],
    calistenia: ["bulgara", "fondosBanco"],
    movilidad: ["extensionRodilla", "flexionRodilla"],
    yoga: ["nino", "puenteYoga"],
  };
  for (const [d, ids] of Object.entries(nuevos)) {
    for (const id of ids) {
      assert.ok(EJERCICIOS[id], id);
      assert.ok(DISCIPLINAS[d].ejercicios.includes(id), `${id} en ${d}`);
      assert.equal(EJERCICIOS[id].disciplina, d);
      assert.equal(EJERCICIOS[id].pasos.length, 5);
    }
  }
  assert.equal(EJERCICIOS.sentadillaGoblet.analizar, analizarSentadilla);
  assert.ok(EJERCICIOS.nino.isometrico && EJERCICIOS.puenteYoga.isometrico);
});

test("cuidados y equipo: los nuevos se sacan cuando corresponde", () => {
  const evita = (id) => CUIDADOS.find((c) => c.id === id).evita;
  assert.ok(evita("rodilla").includes("bulgara"));
  assert.ok(evita("espalda").includes("pesoMuertoRumano"));
  assert.ok(evita("hombro").includes("fondosBanco") && evita("hombro").includes("puenteYoga"));
  // Los de rodilla de Otago son justamente para fortalecerla: se quedan.
  assert.ok(!evita("rodilla").includes("extensionRodilla"));
  const sinNada = { cuidados: [], equipo: [] };
  assert.equal(permitido("pesoMuertoRumano", sinNada), false);
  assert.equal(permitido("sentadillaGoblet", sinNada), false);
  assert.equal(permitido("sentadillaGoblet", { cuidados: [], equipo: ["mancuernas"] }), true);
  assert.equal(permitido("fondosBanco", sinNada), true);
});

// ─── Peso muerto rumano ───

/** cad: flexión de cadera; rod: flexión de rodilla; barra: manos adelante de la mitad del pie (largos de tronco). */
function rumano({ cad = 0, rod = 15, barra = 0.05, miraDerecha = true } = {}) {
  const tobillo = { x: 500, y: 900 };
  const tib = rod / 2;
  const rodilla = mas(tobillo, dir(90 - tib), 220);
  const muslo = 90 - tib + rod;
  const cadera = mas(rodilla, dir(muslo), 230);
  const hombro = mas(cadera, dir(muslo - cad), 280);
  const mitadPie = tobillo.x + 30;
  const muneca = { x: mitadPie + barra * 280, y: hombro.y + 250 };
  const codo = { x: (hombro.x + muneca.x) / 2, y: (hombro.y + muneca.y) / 2 };
  return cuerpo({
    hombro_der: hombro, codo_der: codo, muneca_der: muneca, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo,
    talon_der: { x: tobillo.x - 20, y: tobillo.y + 20 }, punta_der: { x: tobillo.x + 60, y: tobillo.y + 20 },
  }, miraDerecha);
}

test("peso muerto rumano: bien hecho no tiene errores", () => {
  for (const miraDerecha of [true, false]) {
    const r = analizarRumano(serie((p) => rumano({ ...p, miraDerecha }), reps({ cad: 0, rod: 15 }, { cad: 80, rod: 20 })));
    assert.equal(r.repeticiones.length, 4);
    assert.deepEqual(tipos(r), [[], [], [], []]);
    assert.equal(r.puntaje, 100);
  }
});

test("peso muerto rumano: detecta cada error", () => {
  const uno = (arriba, abajo) => tipos(analizarRumano(serie(rumano, reps(arriba, abajo, 2))))[0];
  assert.deepEqual(uno({ cad: 0, rod: 15 }, { cad: 80, rod: 60 }), ["rodillas"]);
  assert.deepEqual(uno({ cad: 0, rod: 15 }, { cad: 45, rod: 20 }), ["poco"]);
  assert.deepEqual(uno({ cad: 0, rod: 15, barra: 0.4 }, { cad: 80, rod: 20, barra: 0.4 }), ["barraLejos"]);
  assert.deepEqual(uno({ cad: -12, rod: 15 }, { cad: 80, rod: 20 }), ["haciaAtras"]);
});

// ─── Sentadilla búlgara ───

const DE_PIE = { delantera: 5, tibia: 2, muslo: 0, trasera: 60, tronco: 6 };
const ABAJO = { delantera: 90, tibia: 15, muslo: 10, trasera: 100, tronco: 18 };
const bulgaras = (abajo = ABAJO) => {
  const claves = [[DE_PIE, 1]];
  for (let i = 0; i < 3; i++) claves.push([abajo, 1.2], [DE_PIE, 1], [DE_PIE, 0.6]);
  return serieEstocadas(claves).map(({ t, p }) => ({ t, a: angulos(p, "der") }));
};

test("sentadilla búlgara: bien hecha no tiene errores, con más tronco que una estocada", () => {
  assert.deepEqual(tipos(bulgara.analizar(bulgaras())), [[], [], []]);
  // El tronco inclinado 28° está bien en la búlgara y es un error en la estocada común.
  assert.deepEqual(tipos(bulgara.analizar(bulgaras({ ...ABAJO, tronco: 28 }))), [[], [], []]);
  assert.ok(tipos(analizarEstocadas(bulgaras({ ...ABAJO, tronco: 28 })))[0].includes("tronco"));
});

test("sentadilla búlgara: detecta cada error con su consejo", () => {
  assert.deepEqual(tipos(bulgara.analizar(bulgaras({ ...ABAJO, delantera: 50, muslo: 30 })))[0], ["profundidad"]);
  assert.deepEqual(tipos(bulgara.analizar(bulgaras({ ...ABAJO, tibia: 45, delantera: 100 })))[0], ["rodillaAdelante"]);
  assert.deepEqual(tipos(bulgara.analizar(bulgaras({ ...ABAJO, tronco: 40 })))[0], ["tronco"]);
  assert.match(bulgara.PROBLEMAS.rodillaAdelante.consejo, /banco/);
});

// ─── Fondos en banco ───

/** codo: flexión del codo (antebrazo vertical, la mano en el banco); tronco: inclinación. */
function fondoBanco({ codo = 10, tronco = 5, miraDerecha = true } = {}) {
  const muneca = { x: 500, y: 600 };
  const codoP = mas(muneca, dir(90), 130);
  const hombro = mas(codoP, dir(90 - codo), 140);
  const cadera = mas(hombro, dir(-90 - tronco), 250);
  const rodilla = mas(cadera, dir(0), 200);
  const tobillo = mas(rodilla, dir(-80), 200);
  return cuerpo({ hombro_der: hombro, codo_der: codoP, muneca_der: muneca, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo }, miraDerecha);
}

test("fondos en banco: bien hechos no tienen errores", () => {
  for (const miraDerecha of [true, false]) {
    const r = banco.analizar(serie((p) => fondoBanco({ ...p, miraDerecha }), reps({ codo: 10 }, { codo: 90 })));
    assert.equal(r.repeticiones.length, 4);
    assert.deepEqual(tipos(r), [[], [], [], []]);
  }
});

test("fondos en banco: detecta cada error", () => {
  const uno = (arriba, abajo) => tipos(banco.analizar(serie(fondoBanco, reps(arriba, abajo, 2))))[0];
  assert.deepEqual(uno({ codo: 10 }, { codo: 60 }), ["profundidad"]);
  assert.deepEqual(uno({ codo: 10 }, { codo: 125 }), ["deMas"]);
  assert.deepEqual(uno({ codo: 40 }, { codo: 90 }), ["sinExtender"]);
  assert.deepEqual(uno({ codo: 10, tronco: 35 }, { codo: 90, tronco: 35 }), ["inclinado"]);
});

// ─── Estirar la rodilla sentado ───

/** est: cuánto se estira la pierna desde 90° (0 = sentado, 90 = recta); atras: tronco hacia atrás. */
function sentado({ est = 0, atras = 0, miraDerecha = true } = {}) {
  const cadera = { x: 400, y: 600 };
  const hombro = mas(cadera, dir(90 + atras), 280);
  const rodilla = mas(cadera, dir(0), 220);
  const tobillo = mas(rodilla, dir(-90 + est), 220);
  return cuerpo({
    hombro_der: hombro, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo,
    // La otra pierna queda doblada, con el pie en el piso.
    cadera_izq: { ...cadera, v: 0.5 }, rodilla_izq: { ...rodilla, v: 0.5 }, tobillo_izq: { ...mas(rodilla, dir(-90), 220), v: 0.5 },
  }, miraDerecha);
}

test("estirar la rodilla: bien hecho no tiene errores, mirando a cada lado", () => {
  for (const miraDerecha of [true, false]) {
    const r = extensionRodilla.analizar(serie((p) => sentado({ ...p, miraDerecha }), reps({ est: 0 }, { est: 85 }, 4, { vuelta: 2.5 })));
    assert.equal(r.repeticiones.length, 4);
    assert.deepEqual(tipos(r), [[], [], [], []]);
    assert.deepEqual(r.avisos, []);
  }
});

test("estirar la rodilla: detecta cada error", () => {
  const uno = (arriba, abajo, o = { vuelta: 2.5 }) => tipos(extensionRodilla.analizar(serie(sentado, reps(arriba, abajo, 2, o))))[0];
  assert.deepEqual(uno({ est: 0 }, { est: 50 }), ["noEstira"]);
  assert.deepEqual(uno({ est: 0 }, { est: 85 }, { vuelta: 0.5 }), ["deGolpe"]);
  assert.deepEqual(uno({ est: 0, atras: 25 }, { est: 85, atras: 25 }), ["atras"]);
});

// ─── Doblar la rodilla de pie ───

/** doblez: flexión de la rodilla que trabaja; muslo: cuánto se adelanta ese muslo; tronco: inclinación. */
function dePie({ doblez = 0, muslo = 0, tronco = 0, miraDerecha = true } = {}) {
  const cadera = { x: 500, y: 450 };
  const hombro = mas(cadera, dir(90 - tronco), 280);
  const rodilla = mas(cadera, dir(-90 + muslo), 230);
  const tobillo = mas(rodilla, dir(-90 + muslo - doblez), 220);
  return cuerpo({
    hombro_der: hombro, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo,
    cadera_izq: { ...cadera, v: 0.5 }, rodilla_izq: { x: 500, y: 680, v: 0.5 }, tobillo_izq: { x: 500, y: 900, v: 0.5 },
  }, miraDerecha);
}

test("doblar la rodilla: bien hecho no tiene errores", () => {
  for (const miraDerecha of [true, false]) {
    const r = flexionRodilla.analizar(serie((p) => dePie({ ...p, miraDerecha }), reps({ doblez: 0 }, { doblez: 100 }, 4, { vuelta: 2.5 })));
    assert.equal(r.repeticiones.length, 4);
    assert.deepEqual(tipos(r), [[], [], [], []]);
  }
});

test("doblar la rodilla: detecta cada error", () => {
  const uno = (arriba, abajo, o = { vuelta: 2.5 }) => tipos(flexionRodilla.analizar(serie(dePie, reps(arriba, abajo, 2, o))))[0];
  assert.deepEqual(uno({ doblez: 0 }, { doblez: 55 }), ["poco"]);
  assert.deepEqual(uno({ doblez: 0 }, { doblez: 100, muslo: 45 }), ["musloAdelante"]);
  assert.deepEqual(uno({ doblez: 0 }, { doblez: 100 }, { vuelta: 0.5 }), ["deGolpe"]);
  assert.deepEqual(uno({ doblez: 0, tronco: 30 }, { doblez: 100, tronco: 30 }), ["inclinado"]);
});

// ─── Postura del niño ───

/** rod: flexión de rodilla; cad: flexión de cadera; cab: cabeza bajo la línea de la espalda. */
function ninoPuntos({ rod = 160, cad = 155, cab = 10, miraDerecha = true } = {}) {
  const rodilla = { x: 600, y: 800 };
  const tobillo = { x: 380, y: 800 };
  const cadera = mas(rodilla, dir(rod), 230);
  const hombro = mas(cadera, dir(rod - cad), 280);
  const oreja = mas(hombro, dir(rod - cad - cab), 80);
  return cuerpo({ hombro_der: hombro, cadera_der: cadera, rodilla_der: rodilla, tobillo_der: tobillo, oreja_der: oreja }, miraDerecha);
}

test("postura del niño: bien hecha no tiene errores y avisa si fue corta", () => {
  for (const miraDerecha of [true, false]) {
    const a = angulos(ninoPuntos({ miraDerecha }), "der");
    assert.ok(Math.abs(a.rodilla - 160) < 1.5 && Math.abs(a.cadera - 155) < 1.5, `${a.rodilla} ${a.cadera}`);
    const r = nino.analizar(quieto((p) => ninoPuntos({ ...p, miraDerecha }), {}));
    assert.equal(r.repeticiones.length, 1);
    assert.deepEqual(tipos(r), [[]]);
    assert.match(r.avisos.join(" "), /30 segundos/);
  }
  assert.deepEqual(nino.analizar(quieto(ninoPuntos, {}, 35)).avisos, []);
});

test("postura del niño: detecta cada error, y de pie no es la postura", () => {
  assert.deepEqual(tipos(nino.analizar(quieto(ninoPuntos, { rod: 125 })))[0], ["cola"]);
  assert.deepEqual(tipos(nino.analizar(quieto(ninoPuntos, { cad: 115 })))[0], ["pecho"]);
  assert.deepEqual(tipos(nino.analizar(quieto(ninoPuntos, { cab: -40 })))[0], ["cabeza"]);
  assert.equal(nino.analizar(quieto(ninoPuntos, { rod: 10, cad: 10 })).repeticiones.length, 0);
});

// ─── Puente (yoga) ───

const enPuente = (postura, segundos = 20) => quieto((p) => hipThrust(p), postura, segundos);

test("puente: bien hecho no tiene errores", () => {
  const r = puente.analizar(enPuente({ cadera: 2 }));
  assert.equal(r.repeticiones.length, 1);
  assert.deepEqual(tipos(r), [[]]);
});

test("puente: detecta cada error, y con la cadera en el piso no es la postura", () => {
  assert.deepEqual(tipos(puente.analizar(enPuente({ cadera: 28 })))[0], ["baja"]);
  assert.deepEqual(tipos(puente.analizar(enPuente({ cadera: -28 })))[0], ["arqueo"]);
  assert.deepEqual(tipos(puente.analizar(enPuente({ cadera: 2, tibia: -40 })))[0], ["piesLejos"]);
  assert.equal(puente.analizar(enPuente({ cadera: 70 })).repeticiones.length, 0);
});
