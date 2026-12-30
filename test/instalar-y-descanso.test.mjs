import { test } from "node:test";
import assert from "node:assert/strict";

import * as descanso from "../js/descanso.js";
import * as instalar from "../js/instalar.js";

test("1.38: el descanso depende del objetivo, la edad y la disciplina", () => {
  assert.equal(descanso.segundosSugeridos({ objetivo: "fuerza", edad: "18a44", experiencia: "seguido" }, "gym"), 120);
  assert.equal(descanso.segundosSugeridos({ objetivo: "musculo", edad: "18a44", experiencia: "seguido" }, "gym"), 90);
  assert.equal(descanso.segundosSugeridos({ objetivo: "moverme", edad: "18a44", experiencia: "empiezo" }, "calistenia"), 90);
  assert.equal(descanso.segundosSugeridos({ objetivo: "activo", edad: "60a74" }, "gym"), 90);
  assert.equal(descanso.segundosSugeridos({ objetivo: "fuerza", edad: "18a44" }, "yoga"), 30);
  assert.equal(descanso.segundosSugeridos({ objetivo: "activo", edad: "75a89" }, "movilidad"), 45);
  assert.equal(descanso.segundosSugeridos(null, "gym"), 60);
});

test("1.38: se ajusta de a 15 segundos entre 15 s y 5 min, y se muestra en minutos", () => {
  assert.equal(descanso.ajustar(60, 15), 75);
  assert.equal(descanso.ajustar(15, -15), 15);
  assert.equal(descanso.ajustar(300, 15), 300);
  assert.equal(descanso.formato(90), "1:30");
  assert.equal(descanso.formato(5.2), "0:06");
  assert.equal(descanso.formato(-3), "0:00");
  assert.equal(descanso.falta(10_000, 4_000), 6);
  assert.equal(descanso.falta(1_000, 4_000), 0);
});

test("1.38: cómo instalar según el celular", () => {
  assert.equal(instalar.comoInstalar({ standalone: true, hayOferta: true }), "instalada");
  assert.equal(instalar.comoInstalar({ ua: "Android Chrome", hayOferta: true }), "boton");
  assert.equal(instalar.comoInstalar({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)" }), "iphone");
  assert.equal(instalar.comoInstalar({ ua: "Firefox" }), "otro");
});

test("1.38: el aviso del inicio sale después de la primera serie y se puede cerrar", () => {
  assert.equal(instalar.mostrarAvisoEnInicio({ como: "boton", sesiones: 0 }), false);
  assert.equal(instalar.mostrarAvisoEnInicio({ como: "boton", sesiones: 1 }), true);
  assert.equal(instalar.mostrarAvisoEnInicio({ como: "iphone", sesiones: 3, cerrado: true }), false);
  assert.equal(instalar.mostrarAvisoEnInicio({ como: "instalada", sesiones: 3 }), false);
  assert.equal(instalar.mostrarAvisoEnInicio({ como: "otro", sesiones: 3 }), false);
});
