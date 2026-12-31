// Service worker de Movete Bien (1.37): la app abre y analiza sin señal.
//
// - La app (HTML, estilos, módulos e íconos) se guarda al instalar, con la
//   versión en el nombre: al publicar una versión nueva se baja de nuevo y se
//   borra la vieja. VERSION y MODULOS tienen que coincidir con js/version.js
//   y con los archivos de js/ (lo controla test/sw.test.mjs).
// - MediaPipe y el modelo de poses se guardan la primera vez que se usan
//   (unos 9 MB, o 30 MB el modo preciso). Desde ahí el análisis anda sin señal.
// - Las páginas se piden primero a internet, para tener siempre la última
//   versión; sin señal se abre la guardada.
// - Lo que se manda a Supabase (POST) no pasa por acá: si no hay señal, lo
//   guarda js/datos.js y lo manda después.

const VERSION = "1.45.0";
const PREFIJO = "movete-bien-app-";
const APP = PREFIJO + VERSION;
const EXTERNOS = "movete-bien-externos-1";

const MODULOS = [
  "abdominales.js",
  "animacion.js",
  "app.js",
  "buscador.js",
  "calidad.js",
  "compartir.js",
  "curl.js",
  "datos.js",
  "descanso.js",
  "dibujo.js",
  "dominadas.js",
  "ejercicios.js",
  "envivo.js",
  "estocadas.js",
  "flexiones.js",
  "fondos.js",
  "geometria.js",
  "grabate.js",
  "hip-thrust.js",
  "historial.js",
  "instalar.js",
  "kine.js",
  "lectura.js",
  "movilidad.js",
  "perfil.js",
  "personita.js",
  "peso-muerto-rumano.js",
  "peso-muerto.js",
  "plan.js",
  "pose.js",
  "press-banca.js",
  "press-militar.js",
  "profundidad.js",
  "progreso.js",
  "remo.js",
  "repeticiones.js",
  "sentadilla.js",
  "serie.js",
  "suavizado.js",
  "terminos.js",
  "triceps.js",
  "variantes.js",
  "version.js",
  "yoga.js",
];

const ARCHIVOS = [
  "./",
  "index.html",
  "privacidad.html",
  "terminos.html",
  "manifest.webmanifest",
  "iconos/icono-180.png",
  "iconos/icono-192.png",
  "iconos/icono-512.png",
  "css/estilos.css?v=" + VERSION,
  ...MODULOS.map((m) => "js/" + m + "?v=" + VERSION),
];

// Qué hacer con cada pedido: "pagina", "app", "externo" o null (no tocarlo).
function estrategia(url, metodo, modo, origen) {
  if (metodo !== "GET") return null;
  const u = new URL(url);
  if (u.origin === origen) return modo === "navigate" ? "pagina" : "app";
  if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/@mediapipe/")) return "externo";
  if (u.hostname === "storage.googleapis.com" && u.pathname.startsWith("/mediapipe-models/")) return "externo";
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") return "externo";
  return null;
}

self.addEventListener("install", (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(APP);
    await cache.addAll(ARCHIVOS.map((a) => new Request(a, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil((async () => {
    for (const nombre of await caches.keys()) {
      if (nombre.startsWith(PREFIJO) && nombre !== APP) await caches.delete(nombre);
    }
    await self.clients.claim();
  })());
});

async function deInternetOGuardada(pedido) {
  const cache = await caches.open(APP);
  try {
    const respuesta = await fetch(pedido);
    if (respuesta.ok) cache.put(pedido, respuesta.clone());
    return respuesta;
  } catch (error) {
    return (await cache.match(pedido, { ignoreSearch: true })) ?? (await cache.match("./")) ?? Promise.reject(error);
  }
}

async function guardadaOInternet(pedido, nombre) {
  const cache = await caches.open(nombre);
  const guardada = await cache.match(pedido);
  if (guardada) return guardada;
  const respuesta = await fetch(pedido);
  if (respuesta.ok || respuesta.type === "opaque") cache.put(pedido, respuesta.clone());
  return respuesta;
}

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  const tipo = estrategia(request.url, request.method, request.mode, self.location.origin);
  if (tipo === "pagina") evento.respondWith(deInternetOGuardada(request));
  else if (tipo === "app") evento.respondWith(guardadaOInternet(request, APP));
  else if (tipo === "externo") evento.respondWith(guardadaOInternet(request, EXTERNOS));
});
