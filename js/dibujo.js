// Dibuja el esqueleto sobre el video, sincronizado con la reproducción.

import { P } from "./geometria.js";

/** Índice del cuadro analizado más cercano al tiempo t (los cuadros están ordenados). */
export function cuadroEn(poses, t) {
  let lo = 0, hi = poses.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (poses[m].t < t) lo = m + 1; else hi = m;
  }
  if (lo > 0 && Math.abs(poses[lo - 1].t - t) < Math.abs(poses[lo].t - t)) lo--;
  return lo;
}

// Las partes del cuerpo que puede marcar un error (las `partes` de cada
// error en PROBLEMAS), con los puntos que las forman.
export const SEGMENTOS = {
  tronco: ["hombro", "cadera"], muslo: ["cadera", "rodilla"], tibia: ["rodilla", "tobillo"],
  pie: ["tobillo", "punta"], brazo: ["hombro", "codo"], antebrazo: ["codo", "muneca"], cuello: ["hombro", "oreja"],
};
const COLOR_MARCA = "#FF3B30";

// Estilo del esqueleto (1.34, idea de Workout-Coach, MIT, sin copiar
// código): cada parte del cuerpo con su color, un halo traslúcido debajo de
// la línea (efecto neón), las articulaciones con un anillo y el centro
// blanco, y el grosor proporcional al video. El lado que no mira a la
// cámara se dibuja más tenue, porque el modelo lo ubica peor.
export const NEON = {
  brazos: "#22D3EE",
  tronco: "#C084FC",
  piernas: "#FBBF24",
  // Todo el esqueleto se pone de este color al llegar abajo.
  llego: "#4ADE80",
  halo: 0.35,          // opacidad del halo
  ladoLejano: 0.45,    // opacidad del lado que no mira a la cámara
  visibilidad: 0.45,   // por debajo, el hueso no se dibuja
};
const PARTES = [
  ["brazos", [["hombro", "codo"], ["codo", "muneca"]]],
  ["tronco", [["hombro", "cadera"], ["hombro", "oreja"]]],
  ["piernas", [["cadera", "rodilla"], ["rodilla", "tobillo"], ["tobillo", "talon"], ["talon", "punta"], ["tobillo", "punta"]]],
];
const ARTICULACIONES = ["hombro", "codo", "muneca", "cadera", "rodilla", "tobillo"];
const CRUCES = [["hombro_izq", "hombro_der"], ["cadera_izq", "cadera_der"]];

/** Grosores según el tamaño del video (el lado corto, como referencia de 720 px). */
export function grosores(ancho, alto) {
  const e = Math.max(0.6, Math.min(ancho, alto) / 720);
  return { linea: Math.max(3, 6 * e), halo: Math.max(10, 20 * e), anillo: Math.max(6, 11 * e), centro: Math.max(3, 6 * e) };
}

/** El lado que mejor se ve (el que mira a la cámara). */
export function ladoCercano(landmarks) {
  const vis = (l) => ["hombro", "cadera", "rodilla", "tobillo"].reduce((s, n) => s + (landmarks[P[`${n}_${l}`]]?.visibility ?? 0), 0);
  return vis("izq") >= vis("der") ? "izq" : "der";
}

/**
 * Dibuja el esqueleto entero (los dos lados) con el estilo neón.
 * `lado`: el que se analiza (se dibuja pleno; el otro, tenue).
 * `anillo`: color de los anillos de las articulaciones (el estado de la
 * repetición). `llego`: todo en verde (el punto más bajo de una buena).
 */
export function trazarNeon(ctx, ancho, alto, landmarks, { lado = ladoCercano(landmarks), anillo = "#FFFFFF", llego = false } = {}, u = NEON) {
  const g = grosores(ancho, alto);
  const visto = (p) => p && (p.visibility ?? 1) >= u.visibilidad;
  const xy = (p) => [p.x * ancho, p.y * alto];
  const otro = lado === "izq" ? "der" : "izq";
  const huesos = []; // [a, b, color, alfa]
  for (const l of [otro, lado]) {
    const alfa = l === lado ? 1 : u.ladoLejano;
    for (const [parte, pares] of PARTES) {
      for (const [a, b] of pares) huesos.push([landmarks[P[`${a}_${l}`]], landmarks[P[`${b}_${l}`]], llego ? u.llego : u[parte], alfa]);
    }
  }
  for (const [a, b] of CRUCES) huesos.push([landmarks[P[a]], landmarks[P[b]], llego ? u.llego : u.tronco, 0.8]);
  const visibles = huesos.filter(([a, b]) => visto(a) && visto(b));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Primero el halo de todo, después las líneas: así el halo no tapa nada.
  for (const [ancho_, campo] of [[g.halo, "halo"], [g.linea, "linea"]]) {
    ctx.lineWidth = ancho_;
    for (const [a, b, color, alfa] of visibles) {
      ctx.globalAlpha = campo === "halo" ? u.halo * alfa : alfa;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(...xy(a));
      ctx.lineTo(...xy(b));
      ctx.stroke();
    }
  }
  for (const l of [otro, lado]) {
    const alfa = l === lado ? 1 : u.ladoLejano;
    for (const n of ARTICULACIONES) {
      const p = landmarks[P[`${n}_${l}`]];
      if (!visto(p)) continue;
      const [x, y] = xy(p);
      ctx.globalAlpha = alfa;
      ctx.lineWidth = Math.max(2, g.linea * 0.45);
      ctx.strokeStyle = llego ? u.llego : anillo;
      ctx.fillStyle = "rgba(12, 15, 22, 0.55)";
      ctx.beginPath(); ctx.arc(x, y, g.anillo, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(x, y, g.centro / 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * La pose en el instante t, interpolada entre los dos cuadros analizados
 * más cercanos: el análisis va a 15 o 30 cuadros por segundo y el video a
 * 30 o 60, así el esqueleto se mueve parejo en vez de a saltos.
 */
export function poseEn(poses, t, huecoMaximo = 0.25) {
  if (!poses.length) return null;
  let i = cuadroEn(poses, t);
  if (poses[i].t > t && i > 0) i--;
  const a = poses[i], b = poses[i + 1];
  if (!a?.landmarks) return poses[cuadroEn(poses, t)]?.landmarks ?? null;
  if (!b?.landmarks || t <= a.t || b.t - a.t > huecoMaximo) return a.landmarks;
  const f = Math.min(1, (t - a.t) / (b.t - a.t));
  return a.landmarks.map((p, k) => {
    const q = b.landmarks[k];
    if (!p || !q) return p ?? q;
    return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, z: (p.z ?? 0) + ((q.z ?? 0) - (p.z ?? 0)) * f,
      visibility: Math.min(p.visibility ?? 1, q.visibility ?? 1) };
  });
}

/**
 * `colorDe(t)` devuelve el color del estado en ese momento (verde en una
 * repetición bien hecha, mandarina con errores): va en los anillos de las
 * articulaciones. `marcasEn(t)` devuelve los errores a marcar en ese
 * momento: [{partes: ["muslo", …], texto}]; esas partes se pintan en rojo y
 * el texto va en una etiqueta. `brillaEn(t)`: todo en verde (el punto más
 * bajo de una repetición bien hecha).
 */
export function dibujar(canvas, video, poses, lado, colorDe = () => "#FFFFFF", marcasEn = () => [], brillaEn = () => false) {
  const ctx = canvas.getContext("2d");
  const ancho = (canvas.width = video.videoWidth);
  const alto = (canvas.height = video.videoHeight);
  ctx.clearRect(0, 0, ancho, alto);
  if (!poses.length) return;
  const t = video.currentTime;
  const landmarks = poseEn(poses, t);
  if (!landmarks) return;
  const punto = (n) => landmarks[P[`${n}_${lado}`]];
  trazarNeon(ctx, ancho, alto, landmarks, { lado, anillo: colorDe(t), llego: brillaEn(t) });

  // Errores: la parte del cuerpo en rojo, más gruesa, y una etiqueta.
  const grosor = grosores(ancho, alto).linea;
  ctx.lineCap = "round";
  const etiquetas = [];
  for (const { partes, texto } of marcasEn(t)) {
    let marcada = false;
    for (const parte of partes) {
      const [a, b] = SEGMENTOS[parte] ?? [];
      const pa = a && punto(a), pb = b && punto(b);
      if (!pa || !pb) continue;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = grosor * 3;
      ctx.beginPath(); ctx.moveTo(pa.x * ancho, pa.y * alto); ctx.lineTo(pb.x * ancho, pb.y * alto); ctx.stroke();
      ctx.strokeStyle = COLOR_MARCA;
      ctx.lineWidth = grosor * 2;
      ctx.beginPath(); ctx.moveTo(pa.x * ancho, pa.y * alto); ctx.lineTo(pb.x * ancho, pb.y * alto); ctx.stroke();
      marcada = true;
    }
    if (marcada && texto) etiquetas.push({ texto });
  }
  // Las etiquetas arriba del video, una debajo de otra, para no tapar la
  // parte marcada; si una no entra a lo ancho, se achica la letra.
  ctx.textBaseline = "middle";
  let y = 8;
  for (const e of etiquetas) {
    let tamano = Math.max(12, Math.round(alto / 48));
    ctx.font = `700 ${tamano}px Archivo, system-ui, sans-serif`;
    const maximo = ancho - 16;
    if (ctx.measureText(e.texto).width + tamano > maximo) {
      tamano = Math.max(8, Math.floor(tamano * maximo / (ctx.measureText(e.texto).width + tamano)));
      ctx.font = `700 ${tamano}px Archivo, system-ui, sans-serif`;
    }
    const w = ctx.measureText(e.texto).width + tamano;
    const h = tamano * 1.7;
    const x = 8;
    ctx.fillStyle = COLOR_MARCA;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, h / 2) : ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(e.texto, x + tamano / 2, y + h / 2);
    y += h + 6;
  }
}

// En vivo (1.33): el esqueleto sobre la cámara, con el mismo estilo neón.
// `anillo`: el color del estado (la última repetición bien o con errores);
// `llego`: todo en verde mientras estás a la profundidad pedida.
export function dibujarPose(canvas, ancho, alto, landmarks, anillo = "#FFFFFF", llego = false) {
  const ctx = canvas.getContext("2d");
  if (canvas.width !== ancho) canvas.width = ancho;
  if (canvas.height !== alto) canvas.height = alto;
  ctx.clearRect(0, 0, ancho, alto);
  if (!landmarks) return;
  trazarNeon(ctx, ancho, alto, landmarks, { anillo, llego });
}
