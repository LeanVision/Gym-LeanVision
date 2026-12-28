// Pasa por el análisis de la app las poses que sacó herramientas/poses.py y
// resume qué marcó en cada video. Sirve para calibrar los umbrales con
// muchos videos a la vez, sin abrir el navegador.
//
//   node herramientas/calibrar.mjs EJERCICIO poses1.json [poses2.json ...]
//   node herramientas/calibrar.mjs sentadilla carpeta/   (todos los .json de la carpeta)
//
// EJERCICIO es la clave de js/ejercicios.js (sentadilla, flexiones, curl,
// pressMilitar, remoBarra...). Si el nombre del archivo dice "good"/"bien" o
// "bad"/"mal", al final cuenta cuántas repeticiones bien hechas marcó con
// error (falsas alarmas) y cuántas mal hechas dejó pasar.
// Con --medidas imprime también las medidas de cada repetición, para ver
// dónde caen los umbrales. Con --json, todo en JSON.

import { readFile, readdir, stat } from "node:fs/promises";
import { join, basename } from "node:path";
import { suavizarPoses } from "../js/suavizado.js";
import { prepararCuadros } from "../js/geometria.js";
import { revisarToma } from "../js/calidad.js";
import { EJERCICIOS } from "../js/ejercicios.js";

const args = process.argv.slice(2);
const opciones = new Set(args.filter((a) => a.startsWith("--")));
const [clave, ...rutas] = args.filter((a) => !a.startsWith("--"));
const ejercicio = EJERCICIOS[clave];
if (!ejercicio) {
  console.error(`Ejercicio desconocido: ${clave}. Opciones: ${Object.keys(EJERCICIOS).join(", ")}`);
  process.exit(1);
}

async function archivos(rutas) {
  const lista = [];
  for (const r of rutas) {
    if ((await stat(r)).isDirectory()) {
      for (const f of (await readdir(r)).sort()) if (f.endsWith(".json")) lista.push(join(r, f));
    } else lista.push(r);
  }
  return lista;
}

/** "bien", "mal" o null según el nombre del archivo. */
export function etiqueta(nombre) {
  const n = nombre.toLowerCase();
  if (/(^|[^a-z])(bad|mal|incorrect)/.test(n)) return "mal";
  if (/(^|[^a-z])(good|bien|correct)/.test(n)) return "bien";
  return null;
}

const resultados = [];
for (const ruta of await archivos(rutas)) {
  const { ancho, alto, poses: crudas } = JSON.parse(await readFile(ruta, "utf8"));
  const poses = suavizarPoses(crudas);
  const { cuadros, lado, vista } = prepararCuadros(poses, ancho, alto);
  const toma = revisarToma(cuadros, vista);
  const analisis = ejercicio.analizar(cuadros);
  const reps = analisis.repeticiones ?? [];
  resultados.push({
    video: basename(ruta, ".json"),
    etiqueta: etiqueta(basename(ruta)),
    lado,
    camara: vista.angulo == null ? null : Math.round(vista.angulo),
    desde3d: vista.desde3d,
    avisos: toma.avisos,
    repeticiones: reps.map((r) => ({
      numero: r.numero,
      puntaje: r.puntaje,
      errores: r.problemas.map((p) => p.tipo),
      medidas: Object.fromEntries(Object.entries(r.medidas ?? {}).map(([k, v]) => [k, typeof v === "number" ? +v.toFixed(2) : v])),
    })),
  });
}

if (opciones.has("--json")) {
  console.log(JSON.stringify(resultados, null, 2));
  process.exit(0);
}

for (const r of resultados) {
  const errores = r.repeticiones.flatMap((x) => x.errores);
  const cuenta = Object.entries(errores.reduce((m, e) => ({ ...m, [e]: (m[e] ?? 0) + 1 }), {}))
    .map(([e, n]) => `${e}×${n}`).join(" ") || "sin errores";
  console.log(`${r.video} [${r.etiqueta ?? "?"}] cámara ${r.camara ?? "?"}°${r.desde3d ? " (3D)" : ""}: ${r.repeticiones.length} reps · ${cuenta}${r.avisos.length ? " · AVISO: " + r.avisos.join(" | ") : ""}`);
  if (opciones.has("--medidas")) for (const x of r.repeticiones) console.log(`   ${x.numero}: ${JSON.stringify(x.medidas)} → ${x.errores.join(",") || "ok"}`);
}

const conEtiqueta = (e) => resultados.filter((r) => r.etiqueta === e).flatMap((r) => r.repeticiones);
const bien = conEtiqueta("bien");
const mal = conEtiqueta("mal");
if (bien.length || mal.length) {
  const falsas = bien.filter((x) => x.errores.length).length;
  const detectadas = mal.filter((x) => x.errores.length).length;
  console.log(`\nBien hechas: ${bien.length} reps, ${falsas} con algún error marcado (falsas alarmas ${bien.length ? Math.round(100 * falsas / bien.length) : 0} %).`);
  console.log(`Mal hechas: ${mal.length} reps, ${detectadas} con algún error marcado (detectadas ${mal.length ? Math.round(100 * detectadas / mal.length) : 0} %).`);
  const porError = {};
  for (const x of bien) for (const e of x.errores) porError[e] = (porError[e] ?? 0) + 1;
  if (Object.keys(porError).length) console.log(`Falsas alarmas por error: ${JSON.stringify(porError)}`);
}
