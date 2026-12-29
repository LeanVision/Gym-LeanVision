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
      { valor: "menos18", texto: "Menos de 18" },
      { valor: "18a44", texto: "Entre 18 y 44" },
      { valor: "45a59", texto: "Entre 45 y 59" },
      { valor: "60a74", texto: "Entre 60 y 74" },
      { valor: "75a89", texto: "Entre 75 y 89" },
      { valor: "90mas", texto: "90 o más" },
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
    // Varias respuestas: lo que le gusta o le interesa probar. Con esto se
    // recomienda la disciplina y se arma la mezcla de la semana.
    id: "gustos",
    titulo: "¿Qué te gusta o te interesa?",
    corto: "Te interesa",
    varias: true,
    ayuda: "Elegí todo lo que quieras. Después te recomiendo por dónde empezar.",
    opciones: [
      { valor: "gym", texto: "Gym", detalle: "Barra, mancuernas y máquinas" },
      { valor: "calistenia", texto: "Calistenia", detalle: "Con el peso de tu cuerpo" },
      { valor: "movilidad", texto: "Movilidad", detalle: "Fuerza y equilibrio, sin impacto" },
      { valor: "yoga", texto: "Yoga", detalle: "Posturas, flexibilidad y calma" },
      { valor: "nose", texto: "No sé, recomendame", solo: true },
    ],
  },
  {
    id: "lugar",
    titulo: "¿Dónde vas a entrenar?",
    corto: "Dónde",
    opciones: [
      { valor: "gimnasio", texto: "En un gimnasio" },
      { valor: "consultorio", texto: "En el consultorio, con mi kine" },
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

// Rangos de edad según la clasificación que usa la OMS, sin cruces: menor,
// adulto joven, adulto medio, adulto mayor, anciano y anciano longevo.
export const MAYORES = ["60a74", "75a89", "90mas"];
export const esMayor = (p) => MAYORES.includes(p?.edad);
export const esMenor = (p) => p?.edad === "menos18";

// Perfiles guardados con los rangos de antes de la 1.26: se pasan al rango
// nuevo que más se parece.
const EDAD_VIEJA = { menos30: "18a44", "30a49": "18a44", "50a64": "45a59", "65mas": "60a74" };
export function migrar(p) {
  if (p && EDAD_VIEJA[p.edad]) return { ...p, edad: EDAD_VIEJA[p.edad] };
  return p;
}

// Respuestas completas: una por pregunta y con un valor que existe.
// Las de varias respuestas no son obligatorias: los perfiles de antes de la
// 1.27 no las tienen y siguen andando.
export function completo(p) {
  return !!p && PREGUNTAS.filter((q) => !q.varias).every((q) => q.opciones.some((o) => o.valor === p[q.id]));
}

const DISCIPLINAS_GUSTOS = ["gym", "calistenia", "movilidad", "yoga"];
/** Las disciplinas que eligió como gustos (sin "no sé"). */
export const gustosDe = (p) => (Array.isArray(p?.gustos) ? p.gustos.filter((g) => DISCIPLINAS_GUSTOS.includes(g)) : []);

const NOMBRES = { gym: "Gym", calistenia: "Calistenia", movilidad: "Movilidad", yoga: "Yoga" };
// Para cada objetivo, qué disciplinas le sirven más, en orden.
const ORDEN = {
  fuerza: ["gym", "calistenia", "movilidad", "yoga"],
  musculo: ["gym", "calistenia", "movilidad", "yoga"],
  moverme: ["movilidad", "yoga", "calistenia", "gym"],
  activo: ["calistenia", "movilidad", "gym", "yoga"],
  flexibilidad: ["yoga", "movilidad", "calistenia", "gym"],
};

// La disciplina que mejor le va, con el motivo en una frase. Si eligió qué le
// gusta, la recomendación sale de entre sus gustos.
export function sugerirDisciplina(p) {
  if (!completo(p)) return null;
  const regla = sugerirPorRespuestas(p);
  const gustos = gustosDe(p);
  if (!gustos.length || gustos.includes(regla.id)) return regla;
  let orden = ORDEN[p.objetivo] ?? ORDEN.activo;
  if (esMayor(p)) orden = ["movilidad", ...orden.filter((d) => d !== "movilidad")];
  if (p.lugar !== "gimnasio" && p.lugar !== "consultorio") orden = [...orden.filter((d) => d !== "gym"), "gym"];
  const id = orden.find((d) => gustos.includes(d));
  return { id, motivo: `Te interesa ${NOMBRES[id]} y es lo que más se acerca a lo que buscás.` };
}

function sugerirPorRespuestas(p) {
  const mayor = esMayor(p);
  const madura = p.edad === "45a59";
  if (p.objetivo === "flexibilidad") return { id: "yoga", motivo: "Buscás flexibilidad y calma." };
  if (mayor) return { id: "movilidad", motivo: "Trabaja fuerza y equilibrio, pensado para después de los 60." };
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
  const mayor = esMayor(p);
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
  const cuantos = Math.min(ejercicios.length, p.experiencia === "empiezo" || esMayor(p) ? 2 : 3);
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
