import { test } from "node:test";
import assert from "node:assert/strict";

import { suavizarPoses, limpiarPoses, corregirLados, quitarSaltos, descartarHuesosRaros, ajustar } from "../js/suavizado.js";

// Un esqueleto de MediaPipe (33 puntos, de 0 a 1) haciendo sentadillas de
// costado. La pierna izquierda va un poco adelante de la derecha, como pasa
// de costado con los pies separados.
const TRONCO = 0.25;
function cuerpo(bajada, { separacion = 0.08 } = {}) {
  const puntos = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.3, z: 0, visibility: 0.9 }));
  const cadera = { x: 0.5 - 0.1 * bajada, y: 0.55 + 0.12 * bajada };
  const pon = (i, x, y) => { puntos[i] = { x, y, z: 0, visibility: 0.9 }; };
  pon(11, cadera.x + 0.06 * bajada, cadera.y - TRONCO);
  pon(12, cadera.x + 0.06 * bajada + 0.01, cadera.y - TRONCO);
  pon(23, cadera.x, cadera.y);
  pon(24, cadera.x + 0.01, cadera.y);
  for (const [lado, dx] of [[0, separacion], [1, 0]]) {
    pon(25 + lado, 0.55 + 0.05 * bajada + dx, 0.72 + 0.02 * bajada);
    pon(27 + lado, 0.52 + dx, 0.9);
    pon(29 + lado, 0.5 + dx, 0.92);
    pon(31 + lado, 0.58 + dx, 0.92);
    pon(13 + lado, cadera.x + 0.1 + dx / 2, cadera.y - 0.15);
    pon(15 + lado, cadera.x + 0.2 + dx / 2, cadera.y - 0.15);
    for (const k of [17, 19, 21]) pon(k + lado, cadera.x + 0.22 + dx / 2, cadera.y - 0.15);
  }
  // En 3D (metros): la misma figura, más o menos a escala.
  const mundo = puntos.map((q) => ({ x: (q.x - 0.5) * 2, y: (q.y - 0.55) * 2, z: 0, visibility: q.visibility }));
  return { landmarks: puntos, mundo };
}
const bajadaEn = (t) => (1 - Math.cos(2 * Math.PI * t / 2)) / 2; // una sentadilla cada 2 s
function serie({ fps = 15, segundos = 4, temblor = 0 } = {}) {
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647) - 0.5;
  return Array.from({ length: fps * segundos }, (_, i) => {
    const t = i / fps;
    const { landmarks, mundo } = cuerpo(bajadaEn(t));
    const ruido = (p) => ({ ...p, x: p.x + temblor * azar(), y: p.y + temblor * azar() });
    return { t, landmarks: landmarks.map(ruido), mundo };
  });
}
const cruzarPiernas = (p) => {
  const l = [...p.landmarks], m = [...p.mundo];
  for (const [i, j] of [[25, 26], [27, 28], [29, 30], [31, 32]]) {
    [l[i], l[j]] = [l[j], l[i]];
    [m[i], m[j]] = [m[j], m[i]];
  }
  return { ...p, landmarks: l, mundo: m };
};

test("corrige los cuadros donde el modelo cruzó las piernas", () => {
  const limpias = serie();
  const crudas = limpias.map((p, i) => (i >= 20 && i < 24 ? cruzarPiernas(p) : p));
  const { poses, cruces } = corregirLados(crudas);
  assert.equal(cruces, 4, "uno por cada cuadro cruzado");
  for (let i = 0; i < poses.length; i++) {
    assert.deepEqual(poses[i].landmarks[25], limpias[i].landmarks[25], `cuadro ${i}`);
    assert.deepEqual(poses[i].mundo[27], limpias[i].mundo[27], `cuadro ${i}`);
  }
});

test("no cruza nada en un movimiento normal, aunque sea rápido", () => {
  assert.equal(corregirLados(serie({ fps: 5 })).cruces, 0);
  assert.equal(corregirLados(serie({ temblor: 0.01 })).cruces, 0);
});

test("un punto que salta un solo cuadro vuelve a su lugar", () => {
  const limpias = serie();
  const crudas = limpias.map((p, i) => {
    if (i !== 30) return p;
    const landmarks = [...p.landmarks];
    landmarks[26] = { ...landmarks[26], x: landmarks[26].x + 0.2, y: landmarks[26].y - 0.1 };
    return { ...p, landmarks };
  });
  const { poses, saltos } = quitarSaltos(crudas);
  assert.equal(saltos, 1);
  const k = poses[30].landmarks[26], bien = limpias[30].landmarks[26];
  assert.ok(Math.hypot(k.x - bien.x, k.y - bien.y) < 0.01);
  // El resto, sin tocar.
  assert.equal(quitarSaltos(limpias).saltos, 0);
});

test("descarta el cuadro con un hueso de largo imposible y lo rellena", () => {
  const limpias = serie();
  const crudas = limpias.map((p, i) => {
    if (i !== 40) return p;
    const mundo = [...p.mundo];
    mundo[27] = { ...mundo[27], y: mundo[27].y + 0.5 }; // la pierna mide el doble
    return { ...p, mundo };
  });
  const limpieza = limpiarPoses(crudas);
  assert.equal(limpieza.cambios.descartados, 1);
  assert.equal(limpieza.poses[40].landmarks, null);
  const r = suavizarPoses(crudas);
  assert.ok(r[40].landmarks && r[40].relleno, "el hueco de un cuadro se rellena");
  const m = r[40].mundo[27], bien = limpias[40].mundo[27];
  assert.ok(Math.hypot(m.x - bien.x, m.y - bien.y) < 0.02);
});

test("si el 3D está raro todo el video, no descarta nada", () => {
  const crudas = serie().map((p, i) => {
    if (i % 3) return p;
    const mundo = [...p.mundo];
    mundo[27] = { ...mundo[27], y: mundo[27].y + 0.5 };
    return { ...p, mundo };
  });
  assert.equal(descartarHuesosRaros(crudas).descartados, 0);
});

test("no mira los huesos de puntos que el modelo no ve", () => {
  const crudas = serie().map((p, i) => {
    if (i !== 40) return p;
    const mundo = [...p.mundo], landmarks = [...p.landmarks];
    mundo[28] = { ...mundo[28], y: mundo[28].y + 0.5 };
    landmarks[28] = { ...landmarks[28], visibility: 0.1 };
    return { ...p, mundo, landmarks };
  });
  assert.equal(descartarHuesosRaros(crudas).descartados, 0);
});

test("la parábola ajusta exacto una curva de segundo grado", () => {
  const ks = [-3, -2, -1, 0, 1, 2, 3];
  const vs = ks.map((k) => 2 + 0.5 * k - 0.3 * k * k);
  assert.ok(Math.abs(ajustar(ks, vs, ks.map(() => 1)) - 2) < 1e-9);
  assert.ok(Math.abs(ajustar([1, 2], [5, 7], [1, 1], 1) - 3) < 1e-9, "recta hacia atrás");
});

test("suaviza el temblor sin achicar el fondo de la sentadilla", () => {
  const crudas = serie({ temblor: 0.02 });
  const limpias = serie();
  const suaves = suavizarPoses(crudas);
  const errorY = (ps) => Math.sqrt(ps.reduce((s, p, i) => s + (p.landmarks[23].y - limpias[i].landmarks[23].y) ** 2, 0) / ps.length);
  assert.ok(errorY(suaves) < errorY(crudas) * 0.8, `${errorY(suaves)} contra ${errorY(crudas)}`);

  // Sin temblor, el fondo (la cadera más abajo) queda casi igual. Un promedio
  // del mismo ancho lo achicaría.
  const sinTemblor = suavizarPoses(limpias);
  const fondo = (ps) => Math.max(...ps.map((p) => p.landmarks[23].y));
  const recorrido = fondo(limpias) - Math.min(...limpias.map((p) => p.landmarks[23].y));
  const perdido = fondo(limpias) - fondo(sinTemblor);
  const promedio = limpias.map((p, i) => {
    const v = limpias.slice(Math.max(0, i - 3), i + 4);
    return v.reduce((s, q) => s + q.landmarks[23].y, 0) / v.length;
  });
  const perdidoPromedio = fondo(limpias) - Math.max(...promedio);
  assert.ok(perdido < recorrido * 0.01, `pierde ${perdido} de ${recorrido}`);
  assert.ok(perdido < perdidoPromedio / 5, `${perdido} contra ${perdidoPromedio} del promedio`);
});

test("en un video parado, el ancho cuenta menos que el alto", () => {
  // Un salto de 0.05 en x en un video de 9:16 es chico; en y, sería grande.
  const crudas = serie().map((p, i) => {
    if (i !== 30) return p;
    const landmarks = [...p.landmarks];
    landmarks[26] = { ...landmarks[26], x: landmarks[26].x + 0.12 };
    return { ...p, landmarks };
  });
  assert.equal(quitarSaltos(crudas).saltos, 1);
  assert.equal(quitarSaltos(crudas, { aspecto: 9 / 16 }).saltos, 0);
});

test("limpia rápido un video largo", () => {
  const crudas = serie({ segundos: 60, temblor: 0.01 });
  const inicio = performance.now();
  suavizarPoses(crudas);
  const ms = performance.now() - inicio;
  assert.ok(ms < 1500, `${ms} ms`);
});

test("el informe cuenta lo que hubo que corregir", async () => {
  const { prepararPoses } = await import("../js/suavizado.js");
  const limpias = serie();
  const { cambios } = prepararPoses(limpias);
  assert.deepEqual({ ...cambios, visibilidad: Math.round(cambios.visibilidad * 10) / 10 },
    { cruces: 0, saltos: 0, cuadrosConSaltos: 0, descartados: 0, rellenados: 0, conPersona: limpias.length, visibilidad: 0.9 });
  const crudas = limpias.map((p, i) => (i % 4 === 1 ? cruzarPiernas(p) : p));
  assert.ok(prepararPoses(crudas).cambios.cruces >= limpias.length / 4 - 1);
});

test("con muchas correcciones o poca seguridad, la toma no es confiable", async () => {
  const { revisarToma } = await import("../js/calidad.js");
  const cuadros = Array.from({ length: 30 }, (_, i) => ({ t: i / 15, a: { separacionHombros: 0.1 } }));
  const bien = { cruces: 0, saltos: 6, cuadrosConSaltos: 1, descartados: 0, rellenados: 0, conPersona: 30, visibilidad: 0.95 };
  assert.ok(revisarToma(cuadros, null, undefined, bien).ok);
  assert.ok(revisarToma(cuadros).ok, "sin informe, como antes");
  const cruzada = revisarToma(cuadros, null, undefined, { ...bien, cruces: 4, descartados: 2 });
  assert.ok(!cruzada.ok && /confundió/.test(cruzada.avisos[0]));
  const saltona = revisarToma(cuadros, null, undefined, { ...bien, saltos: 20, cuadrosConSaltos: 4 });
  assert.ok(!saltona.ok && /saltaban/.test(saltona.avisos[0]));
  const oscura = revisarToma(cuadros, null, undefined, { ...bien, visibilidad: 0.4 });
  assert.ok(!oscura.ok && /luz/.test(oscura.avisos[0]));
});

test("los brazos no cuentan para descartar cuadros por huesos", () => {
  // Con videos reales el brazo en 3D se acorta mucho cuando apunta a la
  // cámara: no es un error de la toma.
  const crudas = serie().map((p, i) => {
    if (i !== 40) return p;
    const mundo = [...p.mundo];
    mundo[13] = { ...mundo[13], x: mundo[12].x, y: mundo[12].y + 0.02 };
    return { ...p, mundo };
  });
  assert.equal(descartarHuesosRaros(crudas).descartados, 0);
});

test("si casi no se vio el cuerpo, no opina desde dónde se filmó", async () => {
  const { revisarToma } = await import("../js/calidad.js");
  const cuadros = Array.from({ length: 30 }, (_, i) => ({ t: i / 15, a: i === 0 ? { separacionHombros: 0.9 } : null }));
  const toma = revisarToma(cuadros, { desde3d: true, angulo: 85 });
  assert.equal(toma.avisos.length, 1);
  assert.match(toma.avisos[0], /cuerpo entero/);
});

test("un salto en la punta de un dedo no cuenta para la toma", () => {
  const crudas = serie().map((p, i) => {
    if (i !== 30) return p;
    const landmarks = [...p.landmarks];
    landmarks[19] = { ...landmarks[19], x: landmarks[19].x + 0.2 };
    return { ...p, landmarks };
  });
  const r = quitarSaltos(crudas);
  assert.equal(r.saltos, 1);
  assert.equal(r.cuadrosConSaltos, 0);
});
