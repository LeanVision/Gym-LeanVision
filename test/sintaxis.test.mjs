// Cada módulo de js/ tiene que compilar: app.js no se importa en los tests
// (usa el DOM), así que un error ahí solo se vería en el celular.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

test("todos los módulos de js/ compilan", () => {
  for (const f of readdirSync(new URL("../js/", import.meta.url)).filter((x) => x.endsWith(".js"))) {
    assert.doesNotThrow(() => execFileSync(process.execPath, ["--check", `js/${f}`], { stdio: "pipe" }), `js/${f}`);
  }
});
