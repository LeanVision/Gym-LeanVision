// Descanso entre series (1.38): un contador en el resultado para volver a la
// próxima serie a tiempo. Los tiempos siguen las recomendaciones generales
// del ACSM (ver docs/criterios-y-fuentes.md): 2 a 3 minutos para fuerza con
// ejercicios grandes, 1 a 2 para músculo, y menos para movilidad y yoga.
// Mayores de 60 y quien recién empieza descansan un poco más.

import { esMayor } from "./perfil.js";

export const MINIMO = 15;
export const MAXIMO = 300;
export const PASO = 15;

const POR_OBJETIVO = { fuerza: 120, musculo: 90, moverme: 60, activo: 60, flexibilidad: 45 };

/** Segundos de descanso sugeridos para esta persona y esta disciplina. */
export function segundosSugeridos(perfil, disciplina) {
  if (disciplina === "yoga" || disciplina === "movilidad") return esMayor(perfil ?? {}) ? 45 : 30;
  let s = POR_OBJETIVO[perfil?.objetivo] ?? 60;
  if (perfil && (esMayor(perfil) || perfil.experiencia === "empiezo")) s = Math.max(s, 90);
  return s;
}

/** Sumar o restar de a 15 segundos, sin salir de 15 s a 5 min. */
export function ajustar(segundos, cambio) {
  return Math.min(MAXIMO, Math.max(MINIMO, Math.round((segundos + cambio) / PASO) * PASO));
}

/** 90 → "1:30". */
export function formato(segundos) {
  const s = Math.max(0, Math.ceil(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Lo que falta, a partir de la hora en que termina (así no se atrasa con la pantalla apagada). */
export function falta(termina, ahora = Date.now()) {
  return Math.max(0, (termina - ahora) / 1000);
}
