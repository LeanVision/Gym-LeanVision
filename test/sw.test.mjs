// El service worker: tiene la misma versión que la app, guarda todos los
// módulos y solo toca lo que tiene que tocar.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

import { VERSION } from "../js/version.js";

const raiz = new URL("..", import.meta.url);
const codigo = readFileSync(new URL("sw.js", raiz), "utf8");
const escuchas = {};
const contexto = { self: { addEventListener: (t, f) => { escuchas[t] = f; }, location: { origin: "https://app.test" } }, URL };
vm.runInNewContext(`${codigo}\nthis.exportado = { VERSION, MODULOS, ARCHIVOS, estrategia };`, contexto);
const sw = contexto.exportado;

test("1.37: el service worker tiene la versión de la app", () => {
  assert.equal(sw.VERSION, VERSION);
});

test("1.37: guarda todos los módulos, las páginas y los estilos con la versión", () => {
  const modulos = readdirSync(new URL("js/", raiz)).filter((f) => f.endsWith(".js")).sort();
  assert.deepEqual([...sw.MODULOS].sort(), modulos);
  for (const a of ["index.html", "privacidad.html", "terminos.html", "manifest.webmanifest", `css/estilos.css?v=${VERSION}`, `js/app.js?v=${VERSION}`]) {
    assert.ok(sw.ARCHIVOS.includes(a), a);
  }
  for (const a of sw.ARCHIVOS.filter((x) => !x.includes("?") && x !== "./")) {
    assert.ok(readFileSync(new URL(a, raiz)), a);
  }
  assert.deepEqual(Object.keys(escuchas).sort(), ["activate", "fetch", "install"]);
});

test("1.37: qué guarda y qué deja pasar", () => {
  const o = "https://app.test";
  const e = (url, metodo = "GET", modo = "cors") => sw.estrategia(url, metodo, modo, o);
  assert.equal(e(`${o}/`, "GET", "navigate"), "pagina");
  assert.equal(e(`${o}/js/app.js?v=${VERSION}`), "app");
  assert.equal(e("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.1/wasm/vision_wasm_internal.wasm"), "externo");
  assert.equal(e("https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task"), "externo");
  assert.equal(e("https://fonts.gstatic.com/s/archivo/x.woff2"), "externo");
  // Lo que se comparte va directo a internet, y nada de otros sitios se guarda.
  assert.equal(e("https://tygtraedzqucjaxjiifh.supabase.co/rest/v1/mb_eventos", "POST"), null);
  assert.equal(e("https://tygtraedzqucjaxjiifh.supabase.co/rest/v1/mb_eventos"), null);
  assert.equal(e("https://cdn.jsdelivr.net/npm/otra-cosa/x.js"), null);
  assert.equal(e(`${o}/index.html`, "POST"), null);
});
