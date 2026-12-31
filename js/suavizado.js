// Limpieza y suavizado de los puntos del modelo antes de calcular ángulos.
//
// MediaPipe ubica cada punto cuadro por cuadro. Además del temblor de unos
// píxeles, de costado comete tres errores típicos que inventan
// repeticiones o errores de técnica:
//
// 1. Cruza los lados: unos cuadros pone la rodilla izquierda donde está la
//    derecha (de costado una pierna tapa a la otra). Se nota porque, si se
//    los vuelve a cruzar, cada punto queda pegado a donde estaba en el cuadro
//    anterior. Se corrigen (1.41).
// 2. Saltos sueltos: un punto se va lejos un solo cuadro y vuelve. Se
//    reemplaza por el promedio de sus vecinos (1.41).
// 3. Huesos imposibles: con los puntos en 3D (en metros) el muslo y la
//    pierna miden casi lo mismo todo el video. Un cuadro donde uno mide mucho
//    más o mucho menos que lo normal está mal ubicado y se descarta; si es
//    corto, se rellena con los vecinos (1.41). Los brazos no: con videos
//    reales, el brazo en 3D se acorta a un tercio cuando apunta a la cámara,
//    porque el modelo calcula mal la profundidad (1.43).
//
// Después:
// 4. Huecos cortos (el modelo pierde a la persona unos cuadros): se rellenan
//    interpolando entre el cuadro anterior y el siguiente.
// 5. Temblor: en cada punto se ajusta una curva (una parábola) a los cuadros
//    vecinos y se toma su valor. A diferencia de un promedio, la parábola
//    sigue la forma del movimiento y no achica el fondo de la sentadilla
//    (Savitzky y Golay, 1964). Pesa más donde el modelo está más seguro
//    (la visibilidad). Solo dentro de tramos continuos (1.41).
//
// Como el análisis se hace con el video entero, se puede mirar el cuadro
// anterior y el siguiente sin atrasar nada. En vivo, el último cuadro solo
// tiene vecinos de un lado: ahí se ajusta una recta, que tiembla menos.

// Huecos de hasta este largo se rellenan; más largos se dejan vacíos.
export const HUECO_MAXIMO = 0.3; // s
// Radio del suavizado, en segundos (a 15 cuadros/s son ±3 cuadros; a 30, ±6).
export const RADIO = 0.2; // s

export const LIMPIEZA = {
  // Se cruzan los lados si así el cambio desde el cuadro anterior baja a
  // menos de esta fracción...
  cruceMejora: 0.5,
  // ...y el cambio sin cruzar era de más de esta fracción del tronco.
  cruceMinimo: 0.25,
  // Un punto saltó si se aleja de sus dos vecinos más que esta fracción del
  // tronco, y los vecinos están cerca entre sí (menos de la mitad del salto).
  salto: 0.3,
  // Un hueso que mide más del doble o menos de la mitad que su largo normal
  // (la mediana del video), o se aleja más de este porcentaje, está mal.
  huesoTolerancia: 0.45,
  // Solo se miran los huesos cuyos dos puntos el modelo ve (de costado, la
  // pierna de atrás tiene puntos 3D poco confiables).
  huesoVisibilidad: 0.5,
  // Si habría que descartar más que esta fracción del video, el problema no
  // es de unos cuadros sueltos: no se descarta nada.
  huesoMaximo: 0.15,
};

const CAMPOS = ["x", "y", "z", "visibility"];

// Los puntos de MediaPipe que tienen pareja del otro lado, por grupo: los
// brazos y las piernas se cruzan por separado.
const PARES = {
  brazo: [[13, 14], [15, 16], [17, 18], [19, 20], [21, 22]],
  pierna: [[25, 26], [27, 28], [29, 30], [31, 32]],
};
// Los huesos que miden siempre lo mismo (en 3D): muslos y piernas. En los
// videos reales de prueba variaron menos del 15 %; los brazos, hasta el 70 %.
const HUESOS = [[23, 25], [25, 27], [24, 26], [26, 28]];
const HOMBROS = [11, 12];
const CADERAS = [23, 24];

// Distancia en la imagen. `aspecto` = ancho / alto: los puntos vienen de 0 a
// 1 en cada eje, y en un video parado una unidad de x es más corta que una de y.
const distancia = (a, b, aspecto = 1) => (a && b ? Math.hypot((a.x - b.x) * aspecto, a.y - b.y) : null);
const distancia3d = (a, b) => (a && b ? Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0)) : null);
const medio = (puntos, [i, j]) => (puntos[i] && puntos[j]
  ? { x: (puntos[i].x + puntos[j].x) / 2, y: (puntos[i].y + puntos[j].y) / 2 } : null);
const tronco = (puntos, aspecto) => distancia(medio(puntos, HOMBROS), medio(puntos, CADERAS), aspecto);
const mediana = (v) => {
  const s = v.filter((x) => x != null && Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

function cruzar(puntos, pares) {
  if (!puntos) return puntos;
  const r = [...puntos];
  for (const [i, j] of pares) [r[i], r[j]] = [r[j], r[i]];
  return r;
}

/**
 * 1. Corrige los cuadros donde el modelo cruzó izquierda y derecha de los
 * brazos o de las piernas. Compara con el último cuadro ya corregido.
 * Devuelve {poses, cruces} (cruces: cuántos grupos se corrigieron).
 */
export function corregirLados(poses, { aspecto = 1, c = LIMPIEZA } = {}) {
  const r = poses.map((p) => ({ ...p }));
  let cruces = 0;
  for (const pares of Object.values(PARES)) {
    let anterior = null;
    for (const p of r) {
      if (!p.landmarks) continue;
      if (anterior) {
        const escala = tronco(p.landmarks, aspecto) ?? tronco(anterior, aspecto);
        const costo = (puntos) => pares.reduce((s, [i, j]) =>
          s + (distancia(puntos[i], anterior[i], aspecto) ?? 0) + (distancia(puntos[j], anterior[j], aspecto) ?? 0), 0);
        const directo = costo(p.landmarks);
        const cruzado = costo(cruzar(p.landmarks, pares));
        if (escala && directo > c.cruceMinimo * escala * pares.length && cruzado < directo * c.cruceMejora) {
          p.landmarks = cruzar(p.landmarks, pares);
          p.mundo = cruzar(p.mundo, pares);
          cruces++;
        }
      }
      anterior = p.landmarks;
    }
  }
  return { poses: r, cruces };
}

// Los puntos que se miden: hombros, codos, muñecas, caderas, rodillas y
// tobillos. Que salte la punta de un dedo no hace dudar de la toma.
const MEDIDOS = new Set([11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]);

/**
 * 2. Un punto que salta lejos un solo cuadro y vuelve se reemplaza por el
 * promedio de sus vecinos (en la imagen y en 3D). Devuelve {poses, saltos,
 * cuadrosConSaltos} (saltos: puntos; cuadrosConSaltos: cuadros donde saltó
 * alguno de los puntos que se miden).
 */
export function quitarSaltos(poses, { aspecto = 1, c = LIMPIEZA } = {}) {
  const r = poses.map((p) => ({ ...p }));
  let saltos = 0;
  let cuadrosConSaltos = 0;
  for (let i = 1; i < r.length - 1; i++) {
    const [a, p, b] = [r[i - 1].landmarks, r[i].landmarks, r[i + 1].landmarks];
    if (!a || !p || !b) continue;
    const escala = tronco(p, aspecto) ?? tronco(a, aspecto);
    if (!escala) continue;
    let landmarks = null;
    let mundo = null;
    let medido = false;
    p.forEach((punto, k) => {
      if (!punto || !a[k] || !b[k]) return;
      const vecinos = distancia(a[k], b[k], aspecto);
      const lejos = Math.min(distancia(punto, a[k], aspecto), distancia(punto, b[k], aspecto));
      if (lejos > c.salto * escala && vecinos < lejos / 2) {
        landmarks ??= [...p];
        landmarks[k] = mezclarPunto(a[k], b[k], 0.5);
        const m = r[i].mundo;
        if (m?.[k] && r[i - 1].mundo?.[k] && r[i + 1].mundo?.[k]) {
          mundo ??= [...m];
          mundo[k] = mezclarPunto(r[i - 1].mundo[k], r[i + 1].mundo[k], 0.5);
        }
        saltos++;
        if (MEDIDOS.has(k)) medido = true;
      }
    });
    if (medido) cuadrosConSaltos++;
    if (landmarks) r[i] = { ...r[i], landmarks, mundo: mundo ?? r[i].mundo };
  }
  return { poses: r, saltos, cuadrosConSaltos };
}

/**
 * 3. Descarta los cuadros donde un hueso (en 3D) mide muy distinto de lo
 * normal en el video. Sin puntos 3D no hace nada. Devuelve {poses, descartados}.
 */
export function descartarHuesosRaros(poses, { c = LIMPIEZA } = {}) {
  const conMundo = poses.filter((p) => p.landmarks && p.mundo);
  if (conMundo.length < 5) return { poses, descartados: 0 };
  const normales = HUESOS.map(([i, j]) => mediana(conMundo.map((p) => distancia3d(p.mundo[i], p.mundo[j]))));
  let descartados = 0;
  const r = poses.map((p) => {
    if (!p.landmarks || !p.mundo) return p;
    const raro = HUESOS.some(([i, j], k) => {
      const visto = (n) => (p.landmarks[n]?.visibility ?? 1) >= c.huesoVisibilidad;
      if (!visto(i) || !visto(j)) return false;
      const largo = distancia3d(p.mundo[i], p.mundo[j]);
      return normales[k] && largo != null && Math.abs(largo / normales[k] - 1) > c.huesoTolerancia;
    });
    if (!raro) return p;
    descartados++;
    return { ...p, landmarks: null, mundo: null, descartado: true };
  });
  if (descartados > c.huesoMaximo * conMundo.length) return { poses, descartados: 0 };
  return { poses: r, descartados };
}

function mezclarPunto(p, q, f) {
  const r = {};
  for (const c of CAMPOS) if (p[c] != null && q?.[c] != null) r[c] = p[c] + (q[c] - p[c]) * f;
  return r;
}
function mezclar(a, b, f) {
  if (!a || !b) return null;
  return a.map((p, i) => (p && b[i] ? mezclarPunto(p, b[i], f) : p));
}

/** 4. Rellena los huecos cortos interpolando landmarks y puntos 3D. */
export function rellenarHuecos(poses, huecoMaximo = HUECO_MAXIMO) {
  const r = poses.map((p) => ({ ...p }));
  let anterior = -1;
  r.forEach((p, i) => {
    if (!p.landmarks) return;
    if (anterior >= 0 && i - anterior > 1 && p.t - r[anterior].t <= huecoMaximo) {
      const a = r[anterior], b = p;
      for (let k = anterior + 1; k < i; k++) {
        const f = (r[k].t - a.t) / (b.t - a.t);
        r[k] = { ...r[k], landmarks: mezclar(a.landmarks, b.landmarks, f), mundo: mezclar(a.mundo, b.mundo, f), relleno: true };
      }
    }
    anterior = i;
  });
  return r;
}

/**
 * El valor en 0 de la curva (de grado `grado`) que mejor pasa por los
 * puntos (k, v) con pesos w: mínimos cuadrados ponderados.
 */
export function ajustar(ks, vs, ws, grado = 2) {
  const n = grado + 1;
  // Sumas de w·k^m y de w·k^m·v.
  const s = Array(2 * n - 1).fill(0);
  const t = Array(n).fill(0);
  ks.forEach((k, i) => {
    let km = 1;
    for (let m = 0; m < 2 * n - 1; m++) {
      s[m] += ws[i] * km;
      if (m < n) t[m] += ws[i] * km * vs[i];
      km *= k;
    }
  });
  // Ecuaciones normales: A·c = t con A[i][j] = s[i + j]. Se resuelve con
  // eliminación de Gauss; si no hay solución, el promedio ponderado.
  const A = Array.from({ length: n }, (_, i) => [...s.slice(i, i + n), t[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let f = col + 1; f < n; f++) if (Math.abs(A[f][col]) > Math.abs(A[piv][col])) piv = f;
    if (Math.abs(A[piv][col]) < 1e-12) return s[0] ? t[0] / s[0] : vs[0];
    [A[col], A[piv]] = [A[piv], A[col]];
    for (let f = 0; f < n; f++) {
      if (f === col) continue;
      const m = A[f][col] / A[col][col];
      for (let j = col; j <= n; j++) A[f][j] -= m * A[col][j];
    }
  }
  return A[0][n] / A[0][0];
}

// El valor en 0 de la parábola (o recta, o promedio) ponderada, con las sumas
// ya hechas: lo mismo que ajustar() pero sin armar arreglos, porque se llama
// una vez por punto, coordenada y cuadro (1.46: en celulares lentos el
// suavizado era lo que más tardaba).
function enCero(grado, s0, s1, s2, s3, s4, t0, t1, t2) {
  if (grado === 2) {
    const det = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2);
    if (Math.abs(det) > 1e-12) return (t0 * (s2 * s4 - s3 * s3) - s1 * (t1 * s4 - s3 * t2) + s2 * (t1 * s3 - s2 * t2)) / det;
  } else if (grado === 1) {
    const det = s0 * s2 - s1 * s1;
    if (Math.abs(det) > 1e-12) return (t0 * s2 - s1 * t1) / det;
  }
  return t0 / s0;
}

function suavizarSerie(serie, radio) {
  // serie: arreglo de arreglos de puntos, todos del mismo tramo continuo.
  return serie.map((base, i) => {
    const desde = Math.max(0, i - radio);
    const hasta = Math.min(serie.length - 1, i + radio);
    // Con vecinos de los dos lados, una parábola; en los bordes, una recta.
    const parejo = i - desde === hasta - i;
    return base.map((punto, j) => {
      if (!punto) return punto;
      // Sumas de w·k^m (s) y de w·k^m·v (t) para x, y, z; visibilidad: promedio.
      let n = 0, s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
      let x0 = 0, x1 = 0, x2 = 0, y0 = 0, y1 = 0, y2 = 0, z0 = 0, z1 = 0, z2 = 0, v0 = 0;
      let faltaX = false, faltaY = false, faltaZ = false, faltaV = false;
      for (let k = desde; k <= hasta; k++) {
        const q = serie[k]?.[j];
        if (!q) continue;
        n++;
        const d = k - i;
        // Pesa más donde el modelo está seguro. Con pesos parejos en el
        // tiempo la parábola baja más el temblor (Savitzky y Golay).
        const w = Math.max(0.05, q.visibility ?? 1);
        const w1 = w * d, w2 = w1 * d;
        s0 += w; s1 += w1; s2 += w2; s3 += w2 * d; s4 += w2 * d * d;
        if (q.x == null) faltaX = true; else { x0 += w * q.x; x1 += w1 * q.x; x2 += w2 * q.x; }
        if (q.y == null) faltaY = true; else { y0 += w * q.y; y1 += w1 * q.y; y2 += w2 * q.y; }
        if (q.z == null) faltaZ = true; else { z0 += w * q.z; z1 += w1 * q.z; z2 += w2 * q.z; }
        if (q.visibility == null) faltaV = true; else v0 += w * q.visibility;
      }
      const grado = n < 3 ? 0 : parejo ? 2 : 1;
      const r = {};
      if (punto.x != null) r.x = faltaX ? punto.x : enCero(grado, s0, s1, s2, s3, s4, x0, x1, x2);
      if (punto.y != null) r.y = faltaY ? punto.y : enCero(grado, s0, s1, s2, s3, s4, y0, y1, y2);
      if (punto.z != null) r.z = faltaZ ? punto.z : enCero(grado, s0, s1, s2, s3, s4, z0, z1, z2);
      if (punto.visibility != null) r.visibility = faltaV ? punto.visibility : v0 / s0;
      return r;
    });
  });
}

/**
 * 1 a 3: limpia los errores del modelo. Devuelve {poses, cambios} con
 * cuántos cruces, saltos y cuadros descartados hubo (para depurar).
 */
export function limpiarPoses(poses, { aspecto = 1, c = LIMPIEZA } = {}) {
  const lados = corregirLados(poses, { aspecto, c });
  const saltos = quitarSaltos(lados.poses, { aspecto, c });
  const huesos = descartarHuesosRaros(saltos.poses, { c });
  return { poses: huesos.poses, cambios: { cruces: lados.cruces, saltos: saltos.saltos, cuadrosConSaltos: saltos.cuadrosConSaltos, descartados: huesos.descartados } };
}

// Los puntos que se miden en casi todos los ejercicios: hombros, caderas,
// rodillas y tobillos. De cada pareja cuenta el lado que mejor se ve (el
// otro, de costado, lo tapa el cuerpo).
const PRINCIPALES = [[11, 12], [23, 24], [25, 26], [27, 28]];
function visibilidadMedia(poses) {
  const v = poses.filter((p) => p.landmarks).map((p) =>
    PRINCIPALES.reduce((s, [i, j]) => s + Math.max(p.landmarks[i]?.visibility ?? 0, p.landmarks[j]?.visibility ?? 0), 0) / PRINCIPALES.length);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/**
 * Devuelve las poses ([{t, landmarks, mundo}]) limpias, con los huecos
 * cortos rellenados y los puntos suavizados, y un informe de lo que hubo que
 * corregir (para saber si la toma es confiable, ver calidad.js):
 * {cruces, saltos, cuadrosConSaltos, descartados, rellenados, conPersona,
 * visibilidad}.
 * No modifica las originales. `aspecto`: ancho / alto del video (si no se
 * sabe, 1).
 */
export function prepararPoses(poses, { radio = RADIO, huecoMaximo = HUECO_MAXIMO, aspecto = 1, limpiar = true } = {}) {
  if (!(aspecto > 0 && Number.isFinite(aspecto))) aspecto = 1; // video sin medidas todavía
  const limpieza = limpiar ? limpiarPoses(poses, { aspecto }) : { poses, cambios: { cruces: 0, saltos: 0, cuadrosConSaltos: 0, descartados: 0 } };
  const r = suavizarTramos(rellenarHuecos(limpieza.poses, huecoMaximo), radio);
  return {
    poses: r,
    cambios: {
      ...limpieza.cambios,
      rellenados: r.filter((p) => p.relleno).length,
      conPersona: poses.filter((p) => p.landmarks).length,
      visibilidad: visibilidadMedia(poses),
    },
  };
}

/** Como prepararPoses, sin el informe. */
export const suavizarPoses = (poses, opciones) => prepararPoses(poses, opciones).poses;

function suavizarTramos(r, radio) {
  if (r.length < 2) return r;
  const fps = (r.length - 1) / (r.at(-1).t - r[0].t || 1);
  const cuadros = Math.max(1, Math.round(radio * fps));
  // Tramos continuos con persona: se suavizan por separado.
  let inicio = 0;
  for (let i = 0; i <= r.length; i++) {
    if (i < r.length && r[i].landmarks) continue;
    if (i - inicio > 1) {
      const tramo = r.slice(inicio, i);
      const landmarks = suavizarSerie(tramo.map((p) => p.landmarks), cuadros);
      const mundo = tramo.every((p) => p.mundo) ? suavizarSerie(tramo.map((p) => p.mundo), cuadros) : null;
      tramo.forEach((p, k) => {
        r[inicio + k] = { ...p, landmarks: landmarks[k], mundo: mundo ? mundo[k] : p.mundo };
      });
    }
    inicio = i + 1;
  }
  return r;
}
