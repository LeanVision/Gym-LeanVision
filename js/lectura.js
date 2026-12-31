// Para leer mejor (1.44): tamaño de letra, más contraste y leer en voz alta.
// Pensado sobre todo para la gente mayor que usa Movilidad, pero lo puede
// elegir cualquiera. Se guarda en el celular y no se comparte.
//
// index.html aplica la letra y el contraste antes de pintar (como el tema),
// para que no se vea un instante la letra chica.

export const LETRAS = ["normal", "grande", "muygrande"];
export const NOMBRE_LETRA = { normal: "Letra normal", grande: "Letra grande", muygrande: "Letra muy grande" };
const CLAVE = "lectura";
const BASE = { letra: "normal", contraste: false, voz: false };

// Lo guardado, siempre completo y con valores válidos.
export function normalizar(x) {
  const l = x && typeof x === "object" ? x : {};
  return {
    letra: LETRAS.includes(l.letra) ? l.letra : BASE.letra,
    contraste: l.contraste === true,
    voz: l.voz === true,
  };
}

export function leer(almacen = globalThis.localStorage) {
  try { return normalizar(JSON.parse(almacen?.getItem(CLAVE) ?? "null")); } catch { return { ...BASE }; }
}
// ¿La persona ya eligió algo alguna vez? Si no, a los mayores se les sugiere.
export function elegido(almacen = globalThis.localStorage) {
  try { return almacen?.getItem(CLAVE) != null; } catch { return false; }
}
export function guardar(cambio, almacen = globalThis.localStorage) {
  const nuevo = normalizar({ ...leer(almacen), ...cambio });
  try { almacen?.setItem(CLAVE, JSON.stringify(nuevo)); } catch { /* sin almacenamiento */ }
  return nuevo;
}

// Pone la letra, el contraste y la voz en <html> (data-letra, data-contraste,
// data-voz). hayVoz: si el navegador puede hablar.
export function aplicar(l, raiz = globalThis.document?.documentElement, hayVoz = !!globalThis.speechSynthesis) {
  if (!raiz) return;
  if (l.letra === "normal") delete raiz.dataset.letra;
  else raiz.dataset.letra = l.letra;
  if (l.contraste) raiz.dataset.contraste = "alto";
  else delete raiz.dataset.contraste;
  // Los botones de escuchar se muestran con CSS: así sirven también en los
  // globos que ya están pintados.
  if (l.voz && hayVoz) raiz.dataset.voz = "si";
  else delete raiz.dataset.voz;
}

export const siguienteLetra = (letra) => LETRAS[(LETRAS.indexOf(letra) + 1) % LETRAS.length];

// Para quien todavía no eligió nada: con 60 años o más, letra grande y el
// botón para escuchar. Si ya eligió, no se toca.
export function sugerida({ mayor, yaElegido }) {
  if (yaElegido || !mayor) return null;
  return { letra: "grande", contraste: false, voz: true };
}

// El texto de un globo o de los pasos, sin etiquetas, listo para decir.
export function textoParaDecir(html) {
  return String(html ?? "")
    .replace(/<(br|\/p|\/li|\/strong|\/h\d)\s*\/?>/gi, ". ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([.!?])\s*\.+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
