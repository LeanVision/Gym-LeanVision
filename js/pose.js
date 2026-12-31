// Estimación de pose en el navegador con MediaPipe (corre en el celular: el
// video no se sube a ningún lado).

// Se puede cambiar desde la página (por ejemplo, para las pruebas).
export const CONFIG = {
  mediapipe: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.1",
};

// Dos modos de análisis. "Preciso" usa el modelo más grande (heavy, ~30 MB
// contra ~9 MB) y el doble de cuadros por segundo, para movimientos rápidos:
// tarda unas 4 veces más.
export const MODOS = {
  rapido: {
    modelo: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task",
    cuadrosPorSegundo: 15,
  },
  preciso: {
    modelo: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task",
    cuadrosPorSegundo: 30,
    // El heavy informa visibilidades más bajas que el full para los mismos
    // puntos (en el video real de sentadilla, la rodilla: mediana 0,58 contra
    // 0,97), y con el umbral de 0,5 se descartaban cuadros buenos. Se
    // reescalan para que los umbrales signifiquen lo mismo en los dos modos.
    escalaVisibilidad: 1.7,
  },
};

// 1.46: el modelo mira la imagen achicada a 256 × 256, así que pasarle un
// video de 1080p o 4K solo gasta tiempo (en celulares lentos, mucho). Se le
// pasa cada cuadro achicado a este lado como mucho: con los videos de prueba
// las medidas dan lo mismo.
export const LADO_MAXIMO = 640; // px

/**
 * Devuelve una función que da el cuadro actual de `video` listo para el
 * modelo: el mismo video si es chico, o una copia achicada en un canvas.
 */
export function achicador(video, lado = LADO_MAXIMO) {
  if (typeof document === "undefined") return () => video;
  let lienzo = null, ctx = null;
  return () => {
    const ancho = video.videoWidth, alto = video.videoHeight;
    const f = lado / Math.max(ancho, alto);
    if (!(f < 1)) return video;
    const w = Math.round(ancho * f), h = Math.round(alto * f);
    if (!lienzo) {
      lienzo = document.createElement("canvas");
      ctx = lienzo.getContext("2d", { alpha: false });
    }
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    ctx.drawImage(video, 0, 0, w, h);
    return lienzo;
  };
}

// Un detector por modo: el primero que se usa queda cargado.
const detectores = {};
// La última marca de tiempo que recibió cada detector: el análisis de un
// video y la cámara en vivo comparten detector, y MediaPipe exige que crezcan.
const marcas = {};

async function crearDetector(modelo) {
  const { FilesetResolver, PoseLandmarker } = await import(`${CONFIG.mediapipe}/vision_bundle.mjs`);
  const archivos = await FilesetResolver.forVisionTasks(`${CONFIG.mediapipe}/wasm`);
  const opciones = (delegate) => ({
    baseOptions: { modelAssetPath: modelo, delegate },
    runningMode: "VIDEO",
    numPoses: 1,
  });
  try {
    const detector = await PoseLandmarker.createFromOptions(archivos, opciones("GPU"));
    detector.enGPU = true;
    detector.crearEnCPU = () => PoseLandmarker.createFromOptions(archivos, opciones("CPU"));
    return detector;
  } catch {
    // Celulares o navegadores sin WebGL: más lento, pero anda.
    return await PoseLandmarker.createFromOptions(archivos, opciones("CPU"));
  }
}

// Algunos navegadores crean el detector con la placa de video pero fallan al
// analizar (WebGL a medias). Si falla un cuadro, se pasa a la versión que usa
// solo el procesador y se sigue con esa.
async function pasarACPU(modo, error) {
  const detector = detectores[modo];
  if (!detector?.enGPU) throw error;
  console.warn("Sin placa de video para el análisis, se usa el procesador", error);
  detector.pasando ??= detector.crearEnCPU().then((enCPU) => {
    try { detector.close(); } catch { /* ya estaba cerrado */ }
    detectores[modo] = enCPU;
    return enCPU;
  });
  return detector.pasando;
}

async function detectorListo(modo, video) {
  const { modelo } = MODOS[modo] ?? MODOS.rapido;
  detectores[modo] ??= await crearDetector(modelo);
  const detector = detectores[modo];
  if (!detector.enGPU || detector.probado) return detector;
  try {
    marcas[modo] = Math.max((marcas[modo] ?? 0) + 1, Math.round(performance.now()));
    detector.detectForVideo(video, marcas[modo]);
    detector.probado = true;
    return detector;
  } catch (error) {
    return pasarACPU(modo, error);
  }
}

// Lo que se lanza cuando la persona cancela el análisis.
function cancelado() {
  const error = new Error("Análisis cancelado");
  error.name = "AbortError";
  return error;
}

// Si el navegador no avisa que terminó de saltar a un cuadro en este tiempo,
// se deja de saltar y se recorre el video reproduciéndolo.
const ESPERA_SALTO = 4000; // ms

/**
 * Espera un evento del video. Con `ms`, devuelve false si no llegó a tiempo
 * (sin `ms` espera siempre). Rechaza si el video da error.
 */
function esperar(video, evento, ms) {
  return new Promise((resolver, rechazar) => {
    let reloj = null;
    const ok = () => { limpiar(); resolver(true); };
    const error = () => { limpiar(); rechazar(new Error("No se pudo leer el video")); };
    const limpiar = () => {
      clearTimeout(reloj);
      video.removeEventListener(evento, ok);
      video.removeEventListener("error", error);
    };
    video.addEventListener(evento, ok, { once: true });
    video.addEventListener("error", error, { once: true });
    if (ms) reloj = setTimeout(() => { limpiar(); resolver(false); }, ms);
  });
}

/**
 * Deja el video listo para leer cuadros. En iPhone (Safari, y Chrome que
 * usa el mismo motor) el video no carga imágenes hasta reproducirlo una vez,
 * así que se lo reproduce y pausa enseguida (está sin sonido).
 */
async function prepararVideo(video) {
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  if (video.readyState < 1) await esperar(video, "loadedmetadata");
  if (video.readyState < 2) {
    try { await video.play(); } catch { /* si no deja reproducir, se sigue igual */ }
    video.pause();
    if (video.readyState < 2) await esperar(video, "loadeddata", ESPERA_SALTO);
  }
}

/**
 * Plan B: recorre el video reproduciéndolo, para navegadores que no avisan
 * al saltar. En cada cuadro a analizar pausa, analiza y sigue: así no se
 * saltea cuadros aunque el modelo sea lento. Sigue desde `desde` segundos.
 */
function recorrerReproduciendo(video, resultado, desde, paso, analizarCuadro, alAvanzar, senal) {
  return new Promise((resolver, rechazar) => {
    let ultimo = desde - paso;
    let terminado = false;
    const seguir = () => video.play().catch((e) => rechazar(new Error(`No se pudo reproducir el video (${e.message})`)));
    const cuadro = (t) => {
      if (terminado) return;
      if (senal?.aborted) {
        terminado = true;
        video.pause();
        rechazar(cancelado());
        return;
      }
      esperarCuadro();
      if (t - ultimo < paso * 0.9) return;
      ultimo = t;
      video.pause();
      analizarCuadro(t);
      alAvanzar(Math.min(1, t / video.duration));
      if (!video.ended) seguir();
    };
    let pedido = 0;
    const esperarCuadro = () => {
      pedido = video.requestVideoFrameCallback
        ? video.requestVideoFrameCallback((_, meta) => cuadro(meta.mediaTime))
        : requestAnimationFrame(() => cuadro(video.currentTime));
    };
    video.addEventListener("ended", () => {
      terminado = true;
      video.cancelVideoFrameCallback?.(pedido);
      cancelAnimationFrame(pedido);
      resolver(resultado);
    }, { once: true });
    video.currentTime = desde;
    esperarCuadro();
    seguir();
  });
}

/**
 * Para la cámara en vivo (js/envivo.js): carga el detector rápido y devuelve
 * una función que analiza el cuadro que se ve ahora en `video` (un <video>
 * con la cámara) y devuelve {landmarks, mundo} (null si no ve a nadie).
 */
export async function detectorEnVivo(video, modo = "rapido") {
  const { escalaVisibilidad = 1 } = MODOS[modo] ?? MODOS.rapido;
  let detector = await detectorListo(modo, video);
  const imagen = achicador(video);
  const escalar = (puntos) => (puntos && escalaVisibilidad !== 1
    ? puntos.map((p) => ({ ...p, visibility: Math.min(1, (p.visibility ?? 1) * escalaVisibilidad) }))
    : puntos);
  const detectar = () => {
    const ultimaMarca = marcas[modo] = Math.max((marcas[modo] ?? 0) + 1, Math.round(performance.now()));
    let r;
    try {
      r = detector.detectForVideo(imagen(), ultimaMarca);
    } catch (error) {
      // Mientras se arma la versión sin placa de video, estos cuadros quedan sin pose.
      detectar.error = error.message;
      pasarACPU(modo, error).then((d) => { detector = d; detectar.estado = "procesador"; },
        (e) => { detectar.estado = `sin procesador: ${e.message}`; detectar.roto = e; });
      return { landmarks: null, mundo: null };
    }
    return { landmarks: escalar(r.landmarks?.[0] ?? null), mundo: escalar(r.worldLandmarks?.[0] ?? null) };
  };
  detectar.estado = detector.enGPU ? "placa de video" : "procesador";
  return detectar;
}

/**
 * Recorre el video cuadro a cuadro y devuelve [{t, landmarks, mundo}]
 * (landmarks = los 33 puntos normalizados, mundo = los mismos en 3D, en
 * metros; null si no se vio a nadie).
 * `alAvanzar(fraccion)` informa el progreso; `modo`: "rapido" o "preciso" (ver MODOS).
 * `senal` (opcional, un AbortSignal): si se cancela, deja de recorrer el
 * video y rechaza con un error de nombre "AbortError".
 */
export async function estimarPoses(video, alAvanzar = () => {}, modo = "rapido", senal = null) {
  const { cuadrosPorSegundo, escalaVisibilidad = 1 } = MODOS[modo] ?? MODOS.rapido;
  if (senal?.aborted) throw cancelado();
  await prepararVideo(video);
  let detector = await detectorListo(modo, video);
  const imagen = achicador(video);
  const duracion = video.duration;
  const paso = 1 / cuadrosPorSegundo;
  const resultado = [];
  // Cada análisis arranca con timestamps nuevos: MediaPipe exige que crezcan.
  const base = Math.max(performance.now(), (marcas[modo] ?? 0) + 1);
  let ultimaMarca = marcas[modo] ?? 0;
  let cambio = null; // el paso a la versión sin placa de video, si hizo falta
  const analizarCuadro = (t) => {
    ultimaMarca = marcas[modo] = Math.max(ultimaMarca + 1, Math.round(base + t * 1000));
    let r;
    try {
      r = detector.detectForVideo(imagen(), ultimaMarca);
    } catch (error) {
      cambio ??= pasarACPU(modo, error);
      r = {};
    }
    // landmarks: en la imagen (2D, lo que usa el análisis); mundo: los mismos
    // puntos en 3D, en metros (para la vista 3D).
    const escalar = (puntos) => (puntos && escalaVisibilidad !== 1
      ? puntos.map((p) => ({ ...p, visibility: Math.min(1, (p.visibility ?? 1) * escalaVisibilidad) }))
      : puntos);
    resultado.push({ t, landmarks: escalar(r.landmarks?.[0] ?? null), mundo: escalar(r.worldLandmarks?.[0] ?? null) });
  };
  for (let t = 0; t < duracion; t += paso) {
    if (senal?.aborted) throw cancelado();
    video.currentTime = t;
    if (!(await esperar(video, "seeked", ESPERA_SALTO))) {
      // Este navegador no avisa al saltar: se sigue reproduciendo el video.
      await recorrerReproduciendo(video, resultado, t, paso, analizarCuadro, alAvanzar, senal);
      break;
    }
    analizarCuadro(t);
    if (cambio) {
      detector = await cambio;
      cambio = null;
      resultado.pop();
      analizarCuadro(t); // el mismo cuadro, con el detector nuevo
    }
    alAvanzar(Math.min(1, t / duracion));
  }
  alAvanzar(1);
  return resultado;
}

/**
 * Cuánto falta para terminar el análisis, en palabras (1.46: en un celular
 * lento puede tardar minutos y sin saberlo la persona lo cancela). Con lo
 * que tardó hasta ahora (s) y la parte hecha (0 a 1); "" al principio,
 * cuando todavía no se puede saber.
 */
export function faltan(segundos, fraccion) {
  if (!(fraccion >= 0.05) || !(segundos >= 3) || fraccion >= 1) return "";
  const resto = segundos * (1 - fraccion) / fraccion;
  if (resto < 15) return "Ya casi está.";
  if (resto < 60) return "Falta menos de un minuto.";
  const minutos = Math.round(resto / 60);
  return minutos === 1 ? "Falta alrededor de un minuto." : `Faltan unos ${minutos} minutos.`;
}
