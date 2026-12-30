// Instalar Movete Bien en el celular (1.38). En Android (Chrome, Edge,
// Samsung) el navegador ofrece instalarla con un toque; en iPhone hay que
// hacerlo desde el menú Compartir de Safari. Si ya está instalada, no se
// muestra nada.

/**
 * Cómo se instala en este celular:
 * "instalada", "boton" (el navegador lo ofrece), "iphone" (con Compartir)
 * u "otro" (desde el menú del navegador).
 */
export function comoInstalar({ ua = "", standalone = false, hayOferta = false } = {}) {
  if (standalone) return "instalada";
  if (hayOferta) return "boton";
  if (/iphone|ipad|ipod/i.test(ua)) return "iphone";
  return "otro";
}

export const PASOS = {
  iphone: "En Safari, tocá Compartir (el cuadrado con la flecha) y después «Agregar a inicio».",
  otro: "Abrí el menú del navegador (los tres puntos) y tocá «Instalar app» o «Agregar a la pantalla principal».",
};

/** El aviso del inicio aparece después de la primera serie, hasta que lo cierren. */
export function mostrarAvisoEnInicio({ como, sesiones = 0, cerrado = false }) {
  return como !== "instalada" && como !== "otro" && sesiones >= 1 && !cerrado;
}
