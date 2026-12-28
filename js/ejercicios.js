// Los ejercicios de la app: tutorial, errores que se revisan y análisis.
// Para agregar uno: su módulo de análisis (como sentadilla.js) y una entrada acá.

import * as sentadilla from "./sentadilla.js";
import * as pesoMuerto from "./peso-muerto.js";
import * as flexiones from "./flexiones.js";
import * as estocadas from "./estocadas.js";
import * as dominadas from "./dominadas.js";
import * as pressBanca from "./press-banca.js";
import * as curl from "./curl.js";
import * as hipThrust from "./hip-thrust.js";
import * as pressMilitar from "./press-militar.js";
import * as remo from "./remo.js";
import * as abdominales from "./abdominales.js";

// Lo que se repite en todas las variantes de abdominales.
const LUMBAR = "Si la zona lumbar se despega del piso: el modelo no tiene puntos en la columna y no lo puede medir. Mantenela apoyada.";
const FILMAR_PISO = "Para los abdominales, el celular bajo: a unos 30-50 cm del piso, de costado, con la cabeza y los pies adentro del cuadro.";

// El celular parado (vertical) aprovecha mejor la imagen cuando la persona
// está de pie o colgada; acostado (horizontal), cuando está acostada o
// sentada con las piernas estiradas. Con la persona más grande en la imagen,
// el modelo ubica mejor los puntos (sobre todo tobillos y pies).
export const ORIENTACION = {
  vertical: "<strong>Celular parado (vertical):</strong> así entrás de la cabeza a los pies ocupando más pantalla.",
  horizontal: "<strong>Celular acostado (horizontal):</strong> en este ejercicio el cuerpo queda a lo largo, y así entra entero y más grande.",
};

export const EJERCICIOS = {
  sentadilla: {
    nombre: "Sentadilla",
    resumen: "Profundidad · tronco · talones",
    color: "#FF9F1C",
    // Dibujo de la tarjeta: viewBox y trazos del muñequito.
    icono: { caja: "0 0 54 64", trazos: '<circle cx="32" cy="9" r="6"/><path d="M30 17l-10 18 14 6-4 18M20 35l-7 22"/>' },
    pasoClave: 3, // el paso que se resalta en el tutorial (desde 0)
    pasos: [
      "Pies al ancho de los hombros, puntas un poco hacia afuera.",
      "Tomá aire, apretá el abdomen y mantené el pecho arriba.",
      "Bajá llevando la cadera hacia atrás y abajo, con las rodillas en la dirección de las puntas de los pies.",
      "Bajá hasta que el muslo quede paralelo al piso, con todo el pie apoyado.",
      "Subí empujando el piso con todo el pie, hasta quedar derecho.",
    ],
    noRevisamos: "Las rodillas que se van hacia adentro: eso se ve de frente, no de costado.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado y que bajes al menos hasta la mitad.",
    problemas: sentadilla.PROBLEMAS,
    analizar: sentadilla.analizarSentadilla,
  },
  pesoMuerto: {
    nombre: "Peso muerto",
    resumen: "Cadera · barra · final",
    color: "#FFB5C8",
    icono: { caja: "0 0 58 60", trazos: '<circle cx="40" cy="10" r="6"/><path d="M36 17L18 28l6 9-4 17M18 28l12 4 2 22M4 46h50"/>' },
    pasoClave: 3,
    pasos: [
      "Pies al ancho de la cadera, con la barra arriba de la mitad del pie (a unos 3 cm de las tibias).",
      "Agachate y agarrá la barra apenas por fuera de las piernas, con los brazos estirados.",
      "Bajá la cadera hasta que las tibias toquen la barra, con los hombros apenas adelante de ella y la espalda recta.",
      "Tomá aire, apretá el abdomen y empujá el piso con las piernas: la barra sube pegada a las piernas, y la cadera y los hombros suben juntos.",
      "Terminá parado derecho, apretando los glúteos, sin tirarte hacia atrás. Bajá por el mismo camino.",
    ],
    noRevisamos: "Si la espalda se redondea: el modelo no tiene puntos en la columna y no lo puede medir bien. Mantenela recta, en especial al despegar la barra del piso.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Que se vean tus manos y la barra durante todo el movimiento."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado y que bajes hasta la barra en cada repetición.",
    problemas: pesoMuerto.PROBLEMAS,
    analizar: pesoMuerto.analizarPesoMuerto,
  },
  flexiones: {
    nombre: "Flexiones de brazos",
    resumen: "Línea · codos · cabeza",
    color: "#FFF8EE",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="54" cy="10" r="6"/><path d="M48 15L6 26M46 17l3 16M4 38h56"/>' },
    pasoClave: 1,
    pasos: [
      "Apoyá las manos en el piso un poco más abiertas que los hombros, justo debajo de ellos.",
      "Estirá las piernas y apoyá las puntas de los pies: el cuerpo en línea recta de la cabeza a los talones.",
      "Apretá el abdomen y los glúteos, y mirá al piso un poco adelante de las manos.",
      "Bajá doblando los codos, pegados al cuerpo (a unos 45°), hasta que el pecho quede cerca del piso.",
      "Empujá el piso hasta estirar los brazos, sin perder la línea del cuerpo.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados: eso se ve de frente o desde arriba, no de costado. Tampoco las flexiones con las rodillas apoyadas: hacelas con las piernas estiradas.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para las flexiones, el celular más bajo: a unos 30-50 cm del piso, de costado."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que bajes doblando los codos.",
    problemas: flexiones.PROBLEMAS,
    analizar: flexiones.analizarFlexiones,
  },
  estocadas: {
    nombre: "Estocadas",
    resumen: "Profundidad · paso · torso",
    color: "#7CF2C0",
    icono: { caja: "0 0 64 64", trazos: '<circle cx="34" cy="9" r="6"/><path d="M33 16l-1 20M32 36l14 8-2 16M32 36l-14 12-12 2"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho, con los pies al ancho de la cadera y el abdomen firme.",
      "Dá un paso largo hacia adelante (o hacia atrás), con el pie de adelante bien apoyado.",
      "Bajá la cadera recto hacia abajo hasta que las dos rodillas queden a unos 90°, con la de atrás cerca del piso.",
      "Mantené el torso derecho y la rodilla de adelante en línea con el pie (puede pasar un poco la punta).",
      "Empujá con el talón de adelante para volver arriba. Alterná las piernas.",
    ],
    noRevisamos: "Si la rodilla de adelante se va hacia adentro: eso se ve de frente, no de costado.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Hacé las estocadas en el lugar, sin avanzar caminando, para no salir del cuadro."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con las dos piernas, y que bajes la rodilla de atrás hacia el piso.",
    problemas: estocadas.PROBLEMAS,
    analizar: estocadas.analizarEstocadas,
  },
  dominadas: {
    nombre: "Dominadas",
    resumen: "Barbilla · brazos · balanceo",
    color: "#9ED8FF",
    icono: { caja: "0 0 56 64", trazos: '<path d="M4 5h48M20 5l5 14M36 5l-5 14"/><circle cx="28" cy="20" r="6"/><path d="M28 27v16l-2 17"/>' },
    pasoClave: 2,
    pasos: [
      "Agarrá la barra con las palmas hacia adelante, las manos un poco más abiertas que los hombros.",
      "Colgate con los brazos estirados, las piernas juntas y el abdomen firme. Bajá los hombros, lejos de las orejas.",
      "Subí llevando el pecho hacia la barra hasta que el mentón la pase, sin patear ni balancearte.",
      "Bajá despacio, controlando, hasta estirar los brazos por completo.",
      "Si todavía no llegás, ayudate con una banda elástica o hacé solo la bajada lenta.",
    ],
    noRevisamos: "Si los hombros se suben hacia las orejas: de costado el modelo no lo distingue bien. Empezá cada repetición bajando los hombros.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para las dominadas, el celular un poco más lejos (3 a 4 metros): que se vean la barra, las manos y los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos y la barra a la vista, y que subas doblando los codos.",
    problemas: dominadas.PROBLEMAS,
    analizar: dominadas.analizarDominadas,
  },
  pressBanca: {
    nombre: "Press de banca",
    resumen: "Pecho · bloqueo · cola",
    color: "#FFE14D",
    icono: { caja: "0 0 64 48", trazos: '<circle cx="54" cy="28" r="5"/><path d="M14 33h34M14 33l-6 12M42 33V12M36 12h12M8 39h44"/>' },
    pasoClave: 2,
    pasos: [
      "Acostate en el banco con los ojos debajo de la barra, los pies firmes en el piso y los glúteos apoyados.",
      "Agarrá la barra un poco más abierta que los hombros, juntá los omóplatos y sacala con los brazos estirados, arriba de los hombros.",
      "Bajala despacio hasta tocar suavemente el pecho, a la altura de la parte baja del esternón, con los codos a unos 45-70° del cuerpo.",
      "Empujá hacia arriba hasta estirar los brazos, sin despegar la cola del banco.",
      "Entrená con alguien que te asista (spotter), sobre todo con peso alto.",
    ],
    noRevisamos: "Si los codos se abren a 90° del cuerpo o la barra se tuerce: eso se ve de frente o desde arriba, no de costado.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para el press de banca, el celular a la altura del banco, de costado: que se vean la barra, los brazos y la cadera."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que bajes la barra doblando los codos.",
    problemas: pressBanca.PROBLEMAS,
    analizar: pressBanca.analizarPressBanca,
  },
  pressMilitar: {
    nombre: "Press militar",
    resumen: "Torso · piernas · bloqueo",
    color: "#FFC48C",
    icono: { caja: "0 0 48 64", trazos: '<path d="M8 6h32"/><circle cx="24" cy="18" r="5"/><path d="M24 24v18l-4 18M24 42l4 18M24 27l-8-6v-15M24 27l8-6v-15"/>' },
    pasoClave: 2,
    pasos: [
      "Parate con los pies al ancho de la cadera y la barra apoyada adelante de los hombros, las manos apenas más abiertas que los hombros.",
      "Apretá el abdomen y los glúteos: el cuerpo firme y derecho, las rodillas estiradas.",
      "Empujá la barra hacia arriba en línea recta, corriendo apenas la cabeza hacia atrás para que pase, hasta estirar los brazos.",
      "Arriba, la barra sobre la mitad del pie y la cabeza un poco adelante, entre los brazos.",
      "Bajá controlando hasta la altura del mentón o la parte alta del pecho.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados o la barra se tuerce: eso se ve de frente, no de costado.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para el press militar, que se vean la barra arriba de la cabeza y los pies: alejá un poco el celular."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos y la barra a la vista, y que empujes hasta estirar los brazos.",
    problemas: pressMilitar.PROBLEMAS,
    analizar: pressMilitar.analizarPressMilitar,
  },
  curl: {
    nombre: "Curl de bíceps",
    resumen: "Balanceo · codo · recorrido",
    color: "#FF8A80",
    icono: { caja: "0 0 48 64", trazos: '<circle cx="24" cy="8" r="6"/><path d="M24 15v24l-5 22M24 39l5 22M24 18v14l10-8"/><circle cx="36" cy="22" r="3"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho con los pies al ancho de la cadera y una mancuerna en cada mano (o la barra), con los brazos estirados.",
      "Pegá los codos al costado del cuerpo y apretá el abdomen.",
      "Subí doblando solo los codos, sin moverlos de lugar y sin balancear el torso, hasta que el antebrazo quede casi vertical.",
      "Bajá despacio hasta estirar los brazos por completo.",
      "Las muñecas firmes, en línea con el antebrazo.",
    ],
    noRevisamos: "Las muñecas dobladas ni si un brazo trabaja más que el otro: de costado se ve bien solo el brazo del lado de la cámara.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para el curl, que el brazo del lado de la cámara no quede tapado por el cuerpo."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con el brazo del lado de la cámara a la vista, y que subas doblando los codos.",
    problemas: curl.PROBLEMAS,
    analizar: curl.analizarCurl,
  },
  hipThrust: {
    nombre: "Hip thrust",
    resumen: "Cadera · pies · bajada",
    color: "#B8C0FF",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="9" cy="20" r="5"/><path d="M14 24l20-2 12 0 4 18M4 30h14v10M34 22v-6"/><circle cx="34" cy="14" r="4"/>' },
    pasoClave: 2,
    pasos: [
      "Sentate en el piso con la parte de abajo de los omóplatos contra el borde de un banco y la barra (con protector) sobre la cadera.",
      "Pies apoyados al ancho de la cadera, a una distancia que arriba deje las tibias verticales.",
      "Empujá con los talones y apretá los glúteos hasta que hombros, cadera y rodillas queden en línea, sin subir de más.",
      "Mirá hacia adelante con el mentón apenas hacia el pecho, sin tirar la cabeza para atrás.",
      "Bajá la cadera despacio, controlando, y volvé a subir.",
    ],
    noRevisamos: "Si la zona lumbar se arquea por su cuenta (el modelo no tiene puntos en la columna; sí vemos si la cadera sube de más) ni si las rodillas se van hacia adentro (se ve de frente).",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para el hip thrust, el celular a la altura del banco, de costado o en diagonal: que se vean los hombros, la cadera y los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo, con la espalda en el banco, y que subas la cadera en cada repetición.",
    problemas: hipThrust.PROBLEMAS,
    analizar: hipThrust.analizarHipThrust,
  },
  // Remo: un grupo con varias formas (ver GRUPOS más abajo).
  remoBarra: {
    nombre: "Remo con barra",
    grupo: "remo",
    resumen: "Torso · impulso · recorrido",
    color: "#C6F36B",
    icono: { caja: "0 0 60 56", trazos: '<circle cx="45" cy="11" r="5"/><path d="M40 16L18 30l6 10-2 14M36 19l-4 12M26 31h14M10 54h40"/>' },
    pasoClave: 2,
    pasos: [
      "Parate con los pies al ancho de la cadera y agarrá la barra un poco más abierta que los hombros.",
      "Doblá apenas las rodillas e inclinate hacia adelante desde la cadera, con la espalda recta, hasta que el torso quede a unos 45° o más.",
      "Tirá la barra hacia el abdomen llevando los codos hacia atrás y juntando los omóplatos, sin mover el torso.",
      "Bajala despacio hasta estirar los brazos.",
      "Mantené el cuello en línea con la espalda, mirando al piso un poco adelante.",
    ],
    noRevisamos: "Si la espalda se redondea: el modelo no tiene puntos en la columna y no lo puede medir. Mantenela recta.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que tires doblando los codos.",
    problemas: remo.conBarra.PROBLEMAS,
    analizar: remo.conBarra.analizar,
  },
  remoPolea: {
    nombre: "Remo en polea",
    grupo: "remo",
    resumen: "Torso · balanceo · recorrido",
    color: "#C6F36B",
    icono: { caja: "0 0 64 48", trazos: '<circle cx="16" cy="9" r="5"/><path d="M16 15v19h16l8 6M16 22l12 6h26M8 36h20M56 20v24"/>' },
    pasoClave: 2,
    pasos: [
      "Sentate con los pies apoyados en la plataforma y las rodillas apenas dobladas.",
      "Agarrá el agarre con los brazos estirados y el torso derecho, el pecho arriba.",
      "Tirá hacia el abdomen llevando los codos hacia atrás y juntando los omóplatos, con el torso quieto.",
      "Volvé despacio hasta estirar los brazos, dejando que los omóplatos se separen, sin inclinarte hacia adelante.",
      "No te tires hacia atrás para mover el peso.",
    ],
    noRevisamos: "Si la espalda se redondea al volver: el modelo no tiene puntos en la columna. Mantenela recta.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para el remo sentado, el celular a la altura del asiento, de costado: que se vean los brazos y los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que tires doblando los codos.",
    problemas: remo.polea.PROBLEMAS,
    analizar: remo.polea.analizar,
  },
  remoMaquina: {
    nombre: "Remo en máquina",
    grupo: "remo",
    resumen: "Pecho · vuelta · recorrido",
    color: "#C6F36B",
    icono: { caja: "0 0 64 52", trazos: '<circle cx="18" cy="9" r="5"/><path d="M18 15v20h18v14M18 22l10 6h12M44 8v28M10 36h26"/>' },
    pasoClave: 2,
    pasos: [
      "Ajustá el asiento para que los agarres queden a la altura del pecho y apoyá el pecho en el apoyo.",
      "Agarrá los agarres con los brazos estirados.",
      "Tirá llevando los codos hacia atrás y juntando los omóplatos, sin despegar el pecho del apoyo.",
      "Volvé despacio hasta estirar los brazos, sin que las placas choquen.",
      "Mantené los hombros abajo, lejos de las orejas.",
    ],
    noRevisamos: "Si los hombros se suben hacia las orejas o los codos se abren: de costado no se distingue bien.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para el remo sentado, el celular a la altura del asiento, de costado: que se vean los brazos y los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que tires doblando los codos.",
    problemas: remo.maquina.PROBLEMAS,
    analizar: remo.maquina.analizar,
  },
  // Abdominales: un grupo con varias variantes (ver GRUPOS más abajo).
  encogimiento: {
    nombre: "Encogimiento",
    grupo: "abdominales",
    resumen: "Pies · ritmo",
    color: "#C3B1FF",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="51" cy="14" r="6"/><path d="M30 38l14-16M30 38L18 22 8 38M44 22l-14 2M4 38h56"/>' },
    pasoClave: 2,
    pasos: [
      "Acostate boca arriba, con las rodillas dobladas y los pies apoyados en el piso, al ancho de la cadera.",
      "Cruzá los brazos sobre el pecho o apoyá apenas las manos detrás de las orejas, sin entrelazar los dedos.",
      "Apretá el abdomen y despegá los hombros del piso, mirando al techo, con un puño de espacio entre el mentón y el pecho.",
      "Arriba, la zona lumbar sigue apoyada y los pies también. Soltá el aire al subir.",
      "Bajá despacio, sin dejarte caer, y volvé a empezar.",
    ],
    noRevisamos: `${LUMBAR} Tampoco si tirás del cuello: con la persona acostada, el modelo no ubica la cabeza con la precisión necesaria (en videos de prueba marcaba el error aun haciéndolo bien). Mirá al techo, con un puño de espacio entre el mentón y el pecho.`,
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [FILMAR_PISO],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, acostado, y que despegues los hombros del piso en cada repetición.",
    problemas: abdominales.encogimiento.PROBLEMAS,
    analizar: abdominales.encogimiento.analizar,
  },
  abdominalCompleto: {
    nombre: "Abdominal completo",
    grupo: "abdominales",
    resumen: "Recorrido · pies · ritmo",
    color: "#C3B1FF",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="40" cy="8" r="6"/><path d="M28 38l9-23M28 38L16 22 6 38M36 17l-12 6M2 38h58"/>' },
    pasoClave: 2,
    pasos: [
      "Acostate boca arriba, con las rodillas dobladas y los pies apoyados (si querés, sujetos debajo de algo).",
      "Cruzá los brazos sobre el pecho.",
      "Subí enrollando la espalda, primero la cabeza y los hombros, hasta quedar sentado con el tronco casi vertical.",
      "Arriba, el pecho va hacia las rodillas y los pies siguen en el piso.",
      "Bajá despacio, vértebra por vértebra, hasta apoyar los hombros.",
    ],
    noRevisamos: `${LUMBAR} Si tenés dolor de espalda, preferí el encogimiento.`,
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [FILMAR_PISO],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, acostado, y que subas hasta quedar sentado.",
    problemas: abdominales.abdominalCompleto.PROBLEMAS,
    analizar: abdominales.abdominalCompleto.analizar,
  },
  elevacionPiernas: {
    nombre: "Elevación de piernas",
    grupo: "abdominales",
    resumen: "Rodillas · recorrido · bajada",
    color: "#C3B1FF",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="55" cy="33" r="5"/><path d="M26 37h22M26 37L23 5M4 41h56"/>' },
    pasoClave: 3,
    pasos: [
      "Acostate boca arriba, con las piernas estiradas y los brazos al costado del cuerpo, las palmas en el piso.",
      "Apretá el abdomen y apoyá bien la zona lumbar contra el piso.",
      "Subí las piernas juntas y estiradas hasta que queden casi verticales.",
      "Bajalas despacio, sin dejarlas caer y sin que la zona lumbar se despegue del piso.",
      "Antes de tocar el piso, volvé a subir.",
    ],
    noRevisamos: `${LUMBAR} Si se despega al bajar las piernas, no las bajes tanto.`,
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [FILMAR_PISO],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, acostado, y que subas las piernas hasta arriba.",
    problemas: abdominales.elevacionPiernas.PROBLEMAS,
    analizar: abdominales.elevacionPiernas.analizar,
  },
  crunchInverso: {
    nombre: "Crunch inverso",
    grupo: "abdominales",
    resumen: "Recorrido · rodillas · ritmo",
    color: "#C3B1FF",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="55" cy="33" r="5"/><path d="M28 37h20M28 37l10-16-14-4M4 41h56"/>' },
    pasoClave: 2,
    pasos: [
      "Acostate boca arriba con los brazos al costado del cuerpo y las palmas en el piso.",
      "Subí las piernas con las rodillas dobladas a 90°: los muslos verticales y las tibias paralelas al piso.",
      "Llevá las rodillas hacia el pecho hasta que la cadera se despegue un poco del piso.",
      "Bajá despacio hasta volver a la posición del principio, con las rodillas siempre dobladas.",
      "No te ayudes balanceando las piernas ni empujando con los brazos.",
    ],
    noRevisamos: LUMBAR,
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [FILMAR_PISO],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, acostado, y que lleves las rodillas hacia el pecho.",
    problemas: abdominales.crunchInverso.PROBLEMAS,
    analizar: abdominales.crunchInverso.analizar,
  },
  plancha: {
    nombre: "Plancha",
    grupo: "abdominales",
    resumen: "Cadera · cabeza · tiempo",
    color: "#C3B1FF",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="54" cy="18" r="5"/><path d="M6 36l42-14M47 23v13h10M4 40h56"/>' },
    // Se queda quieta: no hay repeticiones, se mide cuánto aguantás.
    isometrico: true,
    pasoClave: 2,
    pasos: [
      "Apoyá los antebrazos en el piso, con los codos justo debajo de los hombros.",
      "Estirá las piernas hacia atrás y apoyá las puntas de los pies.",
      "Apretá el abdomen y los glúteos: el cuerpo en línea recta de la cabeza a los talones.",
      "Mirá al piso entre las manos, con el cuello en línea con la espalda.",
      "Aguantá respirando normal. Mejor menos tiempo y bien hecha que mucho y con la cadera caída.",
    ],
    noRevisamos: "Si la zona lumbar se arquea: el modelo no tiene puntos en la columna. Sí revisamos si la cadera cae o sube, que es lo que más se nota.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [FILMAR_PISO, "Grabá la plancha entera, desde que te ponés en posición hasta que bajás."],
    sinRepeticiones: "No encontramos una plancha de más de 3 segundos. Revisá que se vea todo el cuerpo de costado, apoyado en los antebrazos y con las piernas estiradas.",
    problemas: abdominales.plancha.PROBLEMAS,
    analizar: abdominales.plancha.analizar,
  },
};

// Grupos de ejercicios con variantes: en el inicio se ven como una sola
// tarjeta y al tocarla se elige la variante. `detectar` dice qué variante
// parece el video, para avisar si no es la elegida.
export const GRUPOS = {
  remo: {
    nombre: "Remo",
    resumen: "3 formas",
    color: "#C6F36B",
    icono: { caja: "0 0 60 56", trazos: '<circle cx="45" cy="11" r="5"/><path d="M40 16L18 30l6 10-2 14M36 19l-4 12M26 31h14M10 54h40"/>' },
    intro: "Elegí cómo lo hacés. Si el video parece de otra forma, te avisamos.",
    noSeRevisan: "Por ahora no revisamos el remo con mancuerna a una mano ni el remo al mentón.",
    detectar: remo.detectarVariante,
  },
  abdominales: {
    nombre: "Abdominales",
    resumen: "5 variantes",
    color: "#C3B1FF",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="51" cy="14" r="6"/><path d="M30 38l14-16M30 38L18 22 8 38M44 22l-14 2M4 38h56"/>' },
    intro: "Elegí la variante. Si el video parece de otra, te avisamos.",
    noSeRevisan: "Las de giro (bicicleta, oblicuos, russian twist) no se ven de costado: por ahora no las revisamos.",
    detectar: abdominales.detectarVariante,
  },
};
