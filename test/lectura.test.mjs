// Para leer mejor (1.44): letra, contraste y voz.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import * as lectura from "../js/lectura.js";

const almacen = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const raiz = () => ({ dataset: {} });

test("sin nada guardado: letra normal, sin contraste ni voz, y no elegido", () => {
  const a = almacen();
  assert.deepEqual(lectura.leer(a), { letra: "normal", contraste: false, voz: false });
  assert.equal(lectura.elegido(a), false);
});

test("guarda de a una cosa sin perder las otras", () => {
  const a = almacen();
  lectura.guardar({ letra: "grande" }, a);
  lectura.guardar({ voz: true }, a);
  assert.deepEqual(lectura.leer(a), { letra: "grande", contraste: false, voz: true });
  assert.equal(lectura.elegido(a), true);
});

test("lo guardado roto o con valores raros vuelve a lo normal", () => {
  const a = almacen();
  a.setItem("lectura", "{no es json");
  assert.deepEqual(lectura.leer(a), { letra: "normal", contraste: false, voz: false });
  a.setItem("lectura", JSON.stringify({ letra: "gigante", contraste: "si", voz: 1 }));
  assert.deepEqual(lectura.leer(a), { letra: "normal", contraste: false, voz: false });
});

test("aplicar pone y saca la letra, el contraste y la voz en <html>", () => {
  const r = raiz();
  lectura.aplicar({ letra: "muygrande", contraste: true, voz: true }, r, true);
  assert.deepEqual(r.dataset, { letra: "muygrande", contraste: "alto", voz: "si" });
  lectura.aplicar({ letra: "normal", contraste: false, voz: false }, r, true);
  assert.deepEqual(r.dataset, {});
});

test("sin voz en el navegador, el botón de escuchar no aparece", () => {
  const r = raiz();
  lectura.aplicar({ letra: "normal", contraste: false, voz: true }, r, false);
  assert.equal(r.dataset.voz, undefined);
});

test("Aa pasa de normal a grande, a muy grande y vuelve", () => {
  assert.equal(lectura.siguienteLetra("normal"), "grande");
  assert.equal(lectura.siguienteLetra("grande"), "muygrande");
  assert.equal(lectura.siguienteLetra("muygrande"), "normal");
});

test("a los mayores que no eligieron nada se les sugiere letra grande y voz", () => {
  assert.deepEqual(lectura.sugerida({ mayor: true, yaElegido: false }), { letra: "grande", contraste: false, voz: true });
  assert.equal(lectura.sugerida({ mayor: true, yaElegido: true }), null);
  assert.equal(lectura.sugerida({ mayor: false, yaElegido: false }), null);
});

test("el texto para decir no tiene etiquetas y separa las partes", () => {
  assert.equal(lectura.textoParaDecir("<strong>Ojo</strong> con la <em>rodilla</em>"), "Ojo. con la rodilla");
  assert.equal(lectura.textoParaDecir("Bajá lento.<br>Subí."), "Bajá lento. Subí.");
  assert.equal(lectura.textoParaDecir("Pies &amp; manos"), "Pies & manos");
  assert.equal(lectura.textoParaDecir(null), "");
});

test("la hoja de estilos usa rem para la letra, salvo los títulos enormes y los dibujos", () => {
  const css = readFileSync(new URL("../css/estilos.css", import.meta.url), "utf8");
  const chicas = [...css.matchAll(/^([^{\n]*)\{[^}]*font(?:-size)?:[^;]*?\b(\d+(?:\.\d+)?)px/gm)]
    .filter(([, sel, px]) => Number(px) <= 24 && !sel.includes("#grabate-dibujo") && !sel.includes(".icono-letra"))
    .map(([, sel, px]) => `${sel.trim()} ${px}px`);
  assert.deepEqual(chicas, [], "estos textos no crecen con la letra elegida");
});

test("index.html aplica la letra y el contraste antes de pintar", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const cabeza = html.slice(0, html.indexOf("</head>"));
  assert.match(cabeza, /localStorage\.getItem\("lectura"\)/);
  assert.match(cabeza, /dataset\.letra/);
  assert.match(cabeza, /dataset\.contraste/);
});
