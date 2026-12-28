// herramientas/calibrar.mjs: pasa poses guardadas por el análisis de la app
// y cuenta falsas alarmas y errores detectados según el nombre del archivo.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { filmado, sentadillas } from "./esqueletos.mjs";

const correr = promisify(execFile);
const HERRAMIENTA = new URL("../herramientas/calibrar.mjs", import.meta.url).pathname;

async function guardar(carpeta, nombre, reps, giro = 0) {
  const poses = sentadillas(reps).map(({ t, p }) => ({ t, ...filmado(p, giro) }));
  await writeFile(join(carpeta, nombre), JSON.stringify({ ancho: 1000, alto: 1000, poses }));
}

test("calibrar: resume cada video y cuenta falsas alarmas", async () => {
  const carpeta = await mkdtemp(join(tmpdir(), "calibrar-"));
  try {
    const buena = { fondo: { rodilla: 120, tibia: 35, tronco: 40 } };
    const corta = { fondo: { rodilla: 60, tibia: 15, tronco: 20 } };
    await guardar(carpeta, "s01_squat_good_side.json", [buena, buena]);
    await guardar(carpeta, "s01_squat_good_diagonal.json", [buena, buena], 45);
    await guardar(carpeta, "s02_squat_bad_side.json", [corta, corta]);

    const { stdout } = await correr("node", [HERRAMIENTA, "sentadilla", carpeta, "--json"]);
    const resultados = JSON.parse(stdout);
    assert.equal(resultados.length, 3);
    const porNombre = Object.fromEntries(resultados.map((r) => [r.video, r]));
    assert.equal(porNombre.s01_squat_good_side.etiqueta, "bien");
    assert.equal(porNombre.s02_squat_bad_side.etiqueta, "mal");
    assert.equal(porNombre.s01_squat_good_diagonal.desde3d, true);
    for (const r of resultados) assert.equal(r.repeticiones.length, 2);
    assert.deepEqual(porNombre.s02_squat_bad_side.repeticiones.map((x) => x.errores), [["profundidad"], ["profundidad"]]);

    const resumen = (await correr("node", [HERRAMIENTA, "sentadilla", carpeta])).stdout;
    assert.match(resumen, /Bien hechas: 4 reps, 0 con algún error/);
    assert.match(resumen, /Mal hechas: 2 reps, 2 con algún error/);
  } finally {
    await rm(carpeta, { recursive: true });
  }
});
