import { test } from "node:test";
import assert from "node:assert/strict";
import { poseEn, grosores, ladoCercano, trazarNeon, NEON } from "../js/dibujo.js";
import { P } from "../js/geometria.js";

const pose = (x, vis = 1) => Array.from({ length: 33 }, () => ({ x, y: 0.5, z: 0, visibility: vis }));

test("1.34: el esqueleto se interpola entre cuadros analizados", () => {
  const poses = [{ t: 0, landmarks: pose(0.2) }, { t: 0.1, landmarks: pose(0.4) }];
  assert.ok(Math.abs(poseEn(poses, 0.05)[0].x - 0.3) < 1e-9);
  assert.equal(poseEn(poses, 0)[0].x, 0.2);
  assert.equal(poseEn(poses, 0.2)[0].x, 0.4);
  // Con un hueco largo no inventa el movimiento.
  const lejos = [{ t: 0, landmarks: pose(0.2) }, { t: 1, landmarks: pose(0.4) }];
  assert.equal(poseEn(lejos, 0.5)[0].x, 0.2);
  // Sin persona en un cuadro, usa el que hay.
  const hueco = [{ t: 0, landmarks: null }, { t: 0.1, landmarks: pose(0.4) }];
  assert.equal(poseEn(hueco, 0.08)[0].x, 0.4);
  assert.equal(poseEn([], 0), null);
});

test("1.34: los grosores crecen con el video y el lado cercano es el más visible", () => {
  assert.ok(grosores(1920, 1080).linea > grosores(640, 360).linea);
  assert.ok(grosores(640, 360).linea >= 3);
  const l = pose(0.5, 0.9);
  for (const n of ["hombro", "cadera", "rodilla", "tobillo"]) l[P[`${n}_izq`]].visibility = 0.2;
  assert.equal(ladoCercano(l), "der");
});

test("1.34: el estilo neón dibuja halo, línea y articulaciones, y se pone verde abajo", () => {
  const trazos = [];
  const ctx = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : k === "stroke" ? () => trazos.push(o.strokeStyle) : () => {}),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  trazarNeon(ctx, 1280, 720, pose(0.5), { lado: "izq" });
  assert.ok(trazos.includes(NEON.brazos) && trazos.includes(NEON.tronco) && trazos.includes(NEON.piernas));
  trazos.length = 0;
  trazarNeon(ctx, 1280, 720, pose(0.5), { lado: "izq", llego: true });
  assert.ok(trazos.length > 0 && trazos.every((c) => c === NEON.llego));
});
