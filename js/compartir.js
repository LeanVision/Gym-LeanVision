// Video para compartir (1.34): la serie con el esqueleto, las repeticiones,
// el puntaje y la profundidad dibujados encima, para guardarla o mandarla.
//
// Se arma en el celular, cuadro a cuadro, con un <canvas> y MediaRecorder:
// el video no se sube a ningún lado. Sale del celular sólo si la persona lo
// comparte o lo baja.

import { dibujar, cuadroEn } from "./dibujo.js";

export const COMPARTIR = {
  // Lado largo máximo del video que se arma (px): más es más pesado de mandar.
  ladoMaximo: 1280,
  cuadrosPorSegundo: 30,
  bitsPorSegundo: 5_000_000,
  // Cuánto se muestra el puntaje de una repetición después de terminarla (s).
  muestraRep: 1.6,
  // La tarjeta del final, con el puntaje de la serie (s).
  final: 2.2,
};

/** ¿Este navegador puede armar el video? */
export const sePuedeArmar = () => typeof MediaRecorder !== "undefined"
  && typeof HTMLCanvasElement !== "undefined" && !!HTMLCanvasElement.prototype.captureStream;

/** El formato del video: mp4 si se puede (se abre en todos lados), si no webm. */
export function formatoVideo(soporta = (f) => MediaRecorder.isTypeSupported?.(f)) {
  return ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
    .find((f) => soporta(f)) ?? "";
}

/** Nombre del archivo: movete-bien-sentadilla.mp4 */
export function nombreArchivo(ejercicio, formato = "") {
  const base = ejercicio.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "serie";
  return `movete-bien-${base}.${formato.startsWith("video/mp4") ? "mp4" : "webm"}`;
}

/** Medidas del video armado: las del original, achicadas si hace falta (pares, para el codificador). */
export function medidas(ancho, alto, maximo = COMPARTIR.ladoMaximo) {
  const k = Math.min(1, maximo / Math.max(ancho, alto));
  const par = (n) => Math.max(2, Math.round((n * k) / 2) * 2);
  return { ancho: par(ancho), alto: par(alto) };
}

/**
 * Lo que se dibuja encima del video en el momento t (s): la cuenta, el
 * puntaje de la última repetición (un rato después de terminarla) y la
 * profundidad. `profundidad` es el porcentaje de cada cuadro (de
 * profundidad.js), alineado con `cuadros`.
 */
export function estadoEn(t, { repeticiones, isometrico = false, cuadros = [], profundidad = null }, u = COMPARTIR) {
  let cuenta, unidad;
  if (isometrico) {
    const r = repeticiones[0];
    cuenta = r ? Math.floor(Math.max(0, Math.min(t, r.tFin) - r.tInicio)) : 0;
    unidad = cuenta === 1 ? "segundo" : "segundos";
  } else {
    cuenta = repeticiones.filter((r) => r.tFin <= t).length;
    unidad = cuenta === 1 ? "repetición" : "repeticiones";
  }
  const terminada = isometrico ? null
    : [...repeticiones].reverse().find((r) => r.tFin <= t && t - r.tFin <= u.muestraRep);
  const ultima = terminada ? { numero: terminada.numero, puntaje: terminada.puntaje, bien: !terminada.problemas.length } : null;
  // En la repetición en curso: si tiene errores, el borde cambia de color.
  const enCurso = repeticiones.find((r) => t >= r.tInicio && t <= r.tFin);
  const medida = profundidad && cuadros.length ? profundidad[cuadroEn(cuadros, t)] : null;
  return { cuenta, unidad, ultima, enCurso: enCurso ? !enCurso.problemas.length : null, profundidad: medida };
}

const FUENTE = "Archivo, system-ui, sans-serif";
const VERDE = "#34C9A0", MANDARINA = "#FF9F1C", FONDO = "rgba(11, 17, 23, .74)";

function pastilla(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  ctx.fill();
}

/** La barra de profundidad, vertical, a la derecha (en vivo es HTML: ver #envivo-profundidad). */
export function dibujarBarra(ctx, ancho, alto, { porcentaje, mejor, llego }) {
  const u = Math.min(ancho, alto) / 100;
  const w = 7 * u, h = Math.min(alto * 0.46, 60 * u);
  const x = ancho - w - 5 * u, y = (alto - h) / 2;
  pastilla(ctx, x - 1.5 * u, y - 1.5 * u, w + 3 * u, h + 3 * u, w, FONDO);
  // Relleno: verde si ya llegaste al objetivo en esta repetición.
  const lleno = (h * porcentaje) / 100;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, w / 2) : ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, .16)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = llego ? VERDE : "#22d3ee";
  ctx.fillRect(x, y + h - lleno, w, lleno);
  ctx.restore();
  // Hasta dónde llegaste en esta repetición.
  if (mejor > 0) {
    const ym = y + h - (h * mejor) / 100;
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 1.5 * u, ym - 0.5 * u, w + 3 * u, u);
  }
  ctx.font = `800 ${Math.round(3.6 * u)}px ${FUENTE}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#fff";
  ctx.fillText(`${porcentaje} %`, x + w / 2, y + h + 3 * u);
  ctx.textAlign = "start";
}

/** Todo lo de arriba del video: cuenta, puntaje de la rep, profundidad y la marca. */
export function dibujarCapa(ctx, ancho, alto, estado) {
  const u = Math.min(ancho, alto) / 100;
  // La cuenta, abajo a la izquierda.
  ctx.font = `900 ${Math.round(16 * u)}px ${FUENTE}`;
  const numero = String(estado.cuenta);
  const wNumero = ctx.measureText(numero).width;
  ctx.font = `700 ${Math.round(3.6 * u)}px ${FUENTE}`;
  const wUnidad = ctx.measureText(estado.unidad).width;
  const w = Math.max(wNumero, wUnidad) + 8 * u, h = 24 * u;
  const x = 4 * u, y = alto - h - 4 * u;
  pastilla(ctx, x, y, w, h, 5 * u, FONDO);
  if (estado.enCurso != null) {
    ctx.strokeStyle = estado.enCurso ? VERDE : MANDARINA;
    ctx.lineWidth = 0.8 * u;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, 5 * u) : ctx.rect(x, y, w, h);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "alphabetic";
  ctx.font = `900 ${Math.round(16 * u)}px ${FUENTE}`;
  ctx.fillText(numero, x + 4 * u, y + 16.5 * u);
  ctx.font = `700 ${Math.round(3.6 * u)}px ${FUENTE}`;
  ctx.fillText(estado.unidad, x + 4 * u, y + 21 * u);

  // El puntaje de la repetición que acaba de terminar, arriba.
  if (estado.ultima) {
    const texto = `Rep ${estado.ultima.numero} · ${estado.ultima.puntaje}`;
    ctx.font = `800 ${Math.round(5 * u)}px ${FUENTE}`;
    const wt = ctx.measureText(texto).width + 8 * u;
    pastilla(ctx, (ancho - wt) / 2, 5 * u, wt, 10 * u, 5 * u, estado.ultima.bien ? VERDE : MANDARINA);
    ctx.fillStyle = "#0B1117";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(texto, ancho / 2, 10.2 * u);
    ctx.textAlign = "start";
  }

  if (estado.profundidad) dibujarBarra(ctx, ancho, alto, estado.profundidad);

  // La marca, abajo a la derecha.
  ctx.font = `900 ${Math.round(4 * u)}px ${FUENTE}`;
  ctx.textAlign = "end";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255, 255, 255, .9)";
  ctx.fillText("MOVETE BIEN", ancho - 4 * u, alto - 4 * u);
  ctx.textAlign = "start";
}

/** La tarjeta del final: el puntaje de la serie. */
export function dibujarFinal(ctx, ancho, alto, { nombre, puntaje, detalle }) {
  const u = Math.min(ancho, alto) / 100;
  ctx.fillStyle = "rgba(11, 17, 23, .82)";
  ctx.fillRect(0, 0, ancho, alto);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(6 * u)}px ${FUENTE}`;
  ctx.fillText(nombre.toUpperCase(), ancho / 2, alto / 2 - 22 * u);
  ctx.font = `900 ${Math.round(28 * u)}px ${FUENTE}`;
  ctx.fillStyle = puntaje == null ? "#fff" : puntaje >= 80 ? VERDE : MANDARINA;
  ctx.fillText(puntaje == null ? "–" : String(puntaje), ancho / 2, alto / 2);
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${Math.round(4.4 * u)}px ${FUENTE}`;
  ctx.fillText(detalle, ancho / 2, alto / 2 + 19 * u);
  ctx.font = `900 ${Math.round(4.4 * u)}px ${FUENTE}`;
  ctx.fillText("MOVETE BIEN", ancho / 2, alto - 8 * u);
  ctx.textAlign = "start";
}

/**
 * Arma el video. Reproduce el original de principio a fin (tarda lo que dura
 * la serie) y graba lo que se dibuja. Devuelve un Blob, o null si se canceló.
 * `alProgreso(fraccion)`; `senal` es un AbortSignal para cancelar.
 */
export async function armarVideo({ src, poses, lado, cuadros, analisis, isometrico, nombre, profundidad,
  colorDe, marcasEn, brillaEn, alProgreso = () => {}, senal }, u = COMPARTIR) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = src;
  await new Promise((ok, mal) => {
    video.addEventListener("loadeddata", ok, { once: true });
    video.addEventListener("error", () => mal(new Error("No se pudo abrir el video")), { once: true });
  });
  // Las grabaciones de MediaRecorder a veces no traen la duración.
  const duracion = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : (poses.at(-1)?.t ?? 1);

  const { ancho, alto } = medidas(video.videoWidth, video.videoHeight, u.ladoMaximo);
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext("2d");
  const esqueleto = document.createElement("canvas");

  const formato = formatoVideo();
  const stream = lienzo.captureStream(u.cuadrosPorSegundo);
  const grabador = new MediaRecorder(stream, { ...(formato ? { mimeType: formato } : {}), videoBitsPerSecond: u.bitsPorSegundo });
  const partes = [];
  grabador.ondataavailable = (e) => { if (e.data?.size) partes.push(e.data); };
  const terminado = new Promise((ok) => { grabador.onstop = ok; });

  const datosSerie = { repeticiones: analisis.repeticiones, isometrico, cuadros, profundidad };
  const pintar = () => {
    ctx.drawImage(video, 0, 0, ancho, alto);
    dibujar(esqueleto, video, poses, lado, colorDe, marcasEn, brillaEn);
    ctx.drawImage(esqueleto, 0, 0, ancho, alto);
    dibujarCapa(ctx, ancho, alto, estadoEn(video.currentTime, datosSerie, u));
  };
  const reps = analisis.repeticiones.length;
  const final = {
    nombre,
    puntaje: analisis.puntaje,
    detalle: isometrico ? `${analisis.segundos ?? 0} s` : `${reps} ${reps === 1 ? "repetición" : "repeticiones"}`,
  };

  let cancelado = false;
  const cancelar = () => { cancelado = true; video.pause(); };
  senal?.addEventListener("abort", cancelar, { once: true });

  video.currentTime = 0;
  pintar();
  grabador.start(500);
  await video.play();
  await new Promise((ok) => {
    const paso = () => {
      if (cancelado) return ok();
      pintar();
      alProgreso(Math.min(0.95, video.currentTime / duracion));
      if (video.ended) return ok();
      requestAnimationFrame(paso);
    };
    video.addEventListener("ended", () => ok(), { once: true });
    requestAnimationFrame(paso);
  });
  if (!cancelado) {
    // La tarjeta del final, sobre el último cuadro.
    pintar();
    const inicio = performance.now();
    await new Promise((ok) => {
      const paso = () => {
        if (cancelado) return ok();
        pintar();
        dibujarFinal(ctx, ancho, alto, final);
        const hecho = (performance.now() - inicio) / 1000 / u.final;
        alProgreso(0.95 + 0.05 * Math.min(1, hecho));
        if (hecho >= 1) return ok();
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
  }
  grabador.stop();
  await terminado;
  stream.getTracks().forEach((t) => t.stop());
  video.removeAttribute("src");
  video.load();
  if (cancelado) return null;
  return new Blob(partes, { type: grabador.mimeType || formato || "video/webm" });
}
