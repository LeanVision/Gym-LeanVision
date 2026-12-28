// Unas preguntas cortas sobre la persona (objetivo, edad, experiencia, dónde
// entrena y cuántos días), la disciplina que le sugerimos y una semana de
// ejemplo con sus ejercicios. Todo queda guardado solo en el celular.
//
// Las series, repeticiones y tiempos salen de las recomendaciones del ACSM
// (ver docs/criterios-y-fuentes.md, "Perfil y semana sugerida").

export const PREGUNTAS = [
  {
    id: "objetivo",
    titulo: "¿Qué querés lograr?",
    corto: "Objetivo",
    opciones: [
      { valor: "fuerza", texto: "Ponerme más fuerte" },
      { valor: "musculo", texto: "Ganar músculo" },
      { valor: "moverme", texto: "Moverme mejor, sin dolores" },
      { valor: "activo", texto: "Mantenerme activo con los años" },
      { valor: "flexibilidad", texto: "Flexibilidad y calma" },
    ],
  },
  {
    id: "edad",
    titulo: "¿Cuántos años tenés?",
    corto: "Edad",
    opciones: [
      { valor: "menos30", texto: "Menos de 30" },
      { valor: "30a49", texto: "Entre 30 y 49" },
      { valor: "50a64", texto: "Entre 50 y 64" },
      { valor: "65mas", texto: "65 o más" },
    ],
  },
  {
    id: "experiencia",
    titulo: "¿Cuánto entrenás hoy?",
    corto: "Experiencia",
    opciones: [
      { valor: "empiezo", texto: "Recién empiezo" },
      { valor: "aveces", texto: "Entreno a veces" },
      { valor: "seguido", texto: "Entreno seguido" },
    ],
  },
  {
    id: "lugar",
    titulo: "¿Dónde vas a entrenar?",
    corto: "Dónde",
    opciones: [
      { valor: "gimnasio", texto: "En un gimnasio" },
      { valor: "casa", texto: "En casa" },
      { valor: "afuera", texto: "Al aire libre" },
    ],
  },
  {
    id: "dias",
    titulo: "¿Cuántos días por semana?",
    corto: "Días por semana",
    opciones: [1, 2, 3, 4, 5, 6].map((n) => ({ valor: n, texto: n === 1 ? "1 día" : `${n} días` })),
  },
];

// Respuestas completas: una por pregunta y con un valor que existe.
export function completo(p) {
  return !!p && PREGUNTAS.every((q) => q.opciones.some((o) => o.valor === p[q.id]));
}

// La disciplina que mejor le va, con el motivo en una frase.
export function sugerirDisciplina(p) {
  if (!completo(p)) return null;
  const mayor = p.edad === "65mas";
  const madura = p.edad === "50a64";
  if (p.objetivo === "flexibilidad") return { id: "yoga", motivo: "Buscás flexibilidad y calma." };
  if (mayor) return { id: "movilidad", motivo: "Trabaja fuerza y equilibrio, pensado para después de los 65." };
  if (p.objetivo === "moverme" || p.objetivo === "activo") {
    if (madura) return { id: "movilidad", motivo: "Trabaja fuerza y equilibrio, sin peso extra." };
    return p.objetivo === "moverme"
      ? { id: "yoga", motivo: "Querés moverte mejor: las posturas trabajan alineación y movilidad." }
      : { id: "calistenia", motivo: "Querés mantenerte activo: alcanza con el peso de tu cuerpo." };
  }
  if (p.lugar === "gimnasio") return { id: "gym", motivo: "Entrenás en un gimnasio y querés fuerza o músculo." };
  return { id: "calistenia", motivo: "Fuerza con el peso de tu cuerpo, sin necesitar un gimnasio." };
}

// Qué días entrena según cuántos eligió: repartidos, con descanso entre medio
// cuando se puede. 0 es domingo, como Date.getDay().
export const DIAS_SEMANA = { 1: [3], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
export const NOMBRE_DIA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const DIA_CORTO = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function dosis(p, disciplina) {
  const mayor = p.edad === "65mas";
  if (disciplina === "yoga") {
    return mayor ? "Sostené cada postura entre 30 y 60 segundos." : "Sostené cada postura entre 10 y 30 segundos.";
  }
  if (disciplina === "movilidad" || mayor || p.experiencia === "empiezo") {
    return "1 o 2 series de 10 a 15 repeticiones, con poco peso o solo el de tu cuerpo.";
  }
  return "2 a 4 series de 8 a 12 repeticiones, descansando 2 o 3 minutos entre series.";
}

function consejo(p, disciplina) {
  if (disciplina === "yoga") return "";
  if (p.experiencia === "empiezo" && p.dias > 3) return "Al empezar, con 2 o 3 días de fuerza por semana alcanza.";
  if (p.dias >= 4) return "Dejá unas 48 horas antes de volver a trabajar los mismos músculos.";
  return "";
}

// Una semana de ejemplo: los días, los ejercicios de cada día (rotando la
// lista de la disciplina) y cuánto hacer de cada uno.
export function armarSemana(p, disciplina, ejercicios) {
  if (!completo(p) || !ejercicios?.length) return null;
  const cuantos = Math.min(ejercicios.length, p.experiencia === "empiezo" || p.edad === "65mas" ? 2 : 3);
  let i = 0;
  const dias = DIAS_SEMANA[p.dias].map((dia) => {
    const lista = [];
    for (let k = 0; k < cuantos; k++) lista.push(ejercicios[(i + k) % ejercicios.length]);
    i += cuantos;
    return { dia, ejercicios: lista };
  });
  return { dias, dosis: dosis(p, disciplina), consejo: consejo(p, disciplina) };
}

// El día de hoy en la semana, o el próximo día de entrenamiento.
export function hoyEnSemana(semana, hoy = new Date().getDay()) {
  if (!semana) return null;
  const dia = semana.dias.find((d) => d.dia === hoy);
  if (dia) return { hoy: true, ...dia };
  const proximo = semana.dias.find((d) => d.dia > hoy) ?? semana.dias[0];
  return { hoy: false, ...proximo };
}
