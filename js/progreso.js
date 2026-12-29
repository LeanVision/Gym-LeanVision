// Progreso: cómo mejora la técnica en cada ejercicio (primer puntaje contra
// el último) y lo que se va logrando con las semanas de constancia. Todo sale
// del historial del celular.
//
// Los textos de los logros siguen las recomendaciones del ACSM sobre
// entrenamiento de fuerza (ver docs/criterios-y-fuentes.md, "Progreso").

const lunes = (fecha) => {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

/** Cuántas semanas distintas tienen al menos una sesión. */
export function semanasActivas(fechas) {
  return new Set(fechas.filter(Boolean).map(lunes)).size;
}

/**
 * Por ejercicio con dos sesiones o más: el primer puntaje, el último, el
 * mejor y la diferencia. `sesiones` va de la más nueva a la más vieja, como
 * las devuelve js/historial.js. Primero los que más mejoraron.
 */
export function mejoras(sesiones) {
  const por = {};
  for (const s of sesiones) {
    if (s.puntaje == null) continue;
    (por[s.ejercicio] ??= []).push(s);
  }
  return Object.entries(por)
    .filter(([, lista]) => lista.length >= 2)
    .map(([ejercicio, lista]) => {
      const ultima = lista[0].puntaje;
      const primera = lista[lista.length - 1].puntaje;
      return { ejercicio, primera, ultima, mejor: Math.max(...lista.map((s) => s.puntaje)), cambio: ultima - primera, sesiones: lista.length };
    })
    .sort((a, b) => b.cambio - a.cambio);
}

export const LOGROS = [
  { id: "primera", semanas: 0, sesiones: 1, titulo: "Primera serie grabada", texto: "Ya tenés con qué compararte la próxima vez." },
  { id: "tecnica", semanas: 2, sesiones: 0, titulo: "2 semanas", texto: "Al principio mejora sobre todo la técnica: el cuerpo aprende el movimiento." },
  { id: "fuerza", semanas: 6, sesiones: 0, titulo: "6 semanas", texto: "Con 2 o 3 días por semana, a esta altura se suele notar más fuerza." },
  { id: "musculo", semanas: 10, sesiones: 0, titulo: "10 semanas", texto: "Con constancia, además de fuerza se suele ganar algo de músculo." },
  { id: "diaadia", semanas: 12, sesiones: 0, titulo: "3 meses", texto: "Se nota en el día a día: subir escaleras, cargar bolsas, menos rigidez." },
];

/** Los logros, cada uno con si ya lo alcanzó, y el próximo que le falta. */
export function logros(sesiones) {
  const semanas = semanasActivas(sesiones.map((s) => s.fecha));
  const lista = LOGROS.map((l) => ({ ...l, logrado: semanas >= l.semanas && sesiones.length >= l.sesiones }));
  const proximo = lista.find((l) => !l.logrado) ?? null;
  return { semanas, lista, proximo, faltan: proximo ? Math.max(0, proximo.semanas - semanas) : 0 };
}
