// Datos anónimos para entender quién usa Movete Bien y qué ejercicios hace.
// Solo se mandan si la persona dio permiso (pantalla "permiso" o Tu perfil).
// Nunca se manda el video, ni las poses, ni el nombre: solo las respuestas
// del perfil y el resumen de cada análisis (ejercicio, repeticiones, puntaje
// y los errores encontrados). La persona se identifica con un número al azar
// que genera este celular; el email es opcional y es solo para novedades.
//
// Las tablas están en Supabase (proyecto LeanVision-Latam). La app solo puede
// agregar filas: no puede leer nada de lo que mandaron los demás. La clave de
// abajo es la publicable, hecha para ir en el código de la app.

import { VERSION } from "./version.js";

export const SERVIDOR = "https://tygtraedzqucjaxjiifh.supabase.co/rest/v1";
export const CLAVE_PUBLICA = "sb_publishable_pqz05SctC2eI6DyuFGehtA_iKCP2yLr";

const CLAVES = { permiso: "compartir", usuario: "usuarioAnonimo", email: "emailNovedades", apertura: "ultimaApertura" };
const CAMPOS_PERFIL = ["objetivo", "edad", "experiencia", "gustos", "lugar", "dias"];

function leer(clave) {
  try { return localStorage.getItem(clave); } catch { return null; }
}
function escribir(clave, valor) {
  try {
    if (valor == null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, valor);
  } catch { /* sin almacenamiento */ }
}

/** "si", "no" o null si todavía no se preguntó. */
export function permiso() {
  const p = leer(CLAVES.permiso);
  return p === "si" || p === "no" ? p : null;
}
export function decidir(si) {
  escribir(CLAVES.permiso, si ? "si" : "no");
}

/** El número al azar de este celular (se crea la primera vez). */
export function usuario() {
  let id = leer(CLAVES.usuario);
  if (!/^[0-9a-f-]{36}$/.test(id ?? "")) {
    id = globalThis.crypto?.randomUUID?.() ?? uuidDeRespaldo();
    escribir(CLAVES.usuario, id);
  }
  return id;
}
function uuidDeRespaldo() {
  const h = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16));
  h[12] = "4";
  h[16] = ((parseInt(h[16], 16) & 3) | 8).toString(16);
  const s = h.join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

export function plataforma(ua = globalThis.navigator?.userAgent ?? "") {
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  return "otro";
}

/** Agrega una fila a una tabla. No espera ni avisa si falla: la app sigue igual. */
export async function enviar(tabla, fila) {
  try {
    const r = await fetch(`${SERVIDOR}/${tabla}`, {
      method: "POST",
      headers: { apikey: CLAVE_PUBLICA, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(fila),
      keepalive: true,
    });
    return r.ok;
  } catch {
    return false;
  }
}

// Con menos de 18 años no se comparte nada, aunque antes se haya dado permiso.
let menor = false;
export function marcarMenor(si) { menor = !!si; }
export const esMenorDeEdad = () => menor;

/** Manda un evento ("perfil", "analisis" o "abrir") solo si hay permiso. */
export function registrar(tipo, datos = {}) {
  if (menor || permiso() !== "si") return Promise.resolve(false);
  return enviar("mb_eventos", { usuario: usuario(), tipo, datos, version: VERSION, plataforma: plataforma() });
}

/** Solo las respuestas del perfil y la disciplina elegida. */
export function datosPerfil(perfil, disciplina) {
  const d = {};
  for (const c of CAMPOS_PERFIL) if (perfil?.[c] != null) d[c] = perfil[c];
  if (disciplina) d.disciplina = disciplina;
  return d;
}

/** El resumen de un análisis: nada del video, solo el resultado. */
export function datosAnalisis({ ejercicio, disciplina, analisis, vista, toma }) {
  return {
    ejercicio,
    disciplina: disciplina ?? null,
    reps: analisis.repeticiones.length,
    puntaje: analisis.puntaje ?? null,
    errores: analisis.principales.slice(0, 3).map(({ tipo }) => tipo),
    modo: vista?.desde3d ? "3d" : "2d",
    toma_ok: toma?.ok ?? null,
  };
}

/** Una vez por día, para saber cuánta gente vuelve a usar la app. */
export function registrarApertura(hoy = new Date()) {
  const dia = hoy.toISOString().slice(0, 10);
  if (permiso() !== "si" || leer(CLAVES.apertura) === dia) return Promise.resolve(false);
  escribir(CLAVES.apertura, dia);
  return registrar("abrir");
}

export const emailValido = (e) => typeof e === "string" && e.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());
export const emailGuardado = () => leer(CLAVES.email);

/** Guarda el email para novedades (en el servidor y, para mostrarlo, acá). */
export async function guardarEmail(email) {
  const limpio = email.trim().toLowerCase();
  if (menor || !emailValido(limpio)) return false;
  const ok = await enviar("mb_contactos", { usuario: usuario(), email: limpio, novedades: true });
  if (ok) escribir(CLAVES.email, limpio);
  return ok;
}

/**
 * Borra en el servidor todo lo compartido desde este celular, deja de
 * compartir y cambia el número al azar (lo nuevo no se junta con lo viejo).
 */
export async function borrarCompartido() {
  const ok = await enviar("mb_bajas", { usuario: usuario() });
  if (ok) {
    escribir(CLAVES.usuario, null);
    escribir(CLAVES.email, null);
    decidir(false);
  }
  return ok;
}
