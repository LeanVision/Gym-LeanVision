// Términos y condiciones (terminos.html). Cuando cambien de verdad, subir
// TERMINOS: a quien ya los había aceptado le aparece un aviso en el inicio
// para leerlos de nuevo. La aceptación se guarda solo en el celular.

export const TERMINOS = "2026-12-30";

// Hay que avisar si nunca los aceptó o si aceptó una versión anterior.
export function hayQueAvisar(aceptados) {
  return aceptados !== TERMINOS;
}

// Lo que se guarda al aceptar: la versión y cuándo.
export function aceptacion(ahora = new Date()) {
  return JSON.stringify({ version: TERMINOS, fecha: ahora.toISOString() });
}

// Lee lo guardado; cualquier cosa rara cuenta como no aceptado.
export function versionAceptada(guardado) {
  try { return JSON.parse(guardado ?? "null")?.version ?? null; } catch { return null; }
}
