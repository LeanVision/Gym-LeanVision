// Los ejercicios de la app: tutorial, errores que se revisan y análisis.
// Para agregar uno: su módulo de análisis (como sentadilla.js) y una entrada acá.

import * as sentadilla from "./sentadilla.js";
import * as pesoMuerto from "./peso-muerto.js";
import * as pesoMuertoRumano from "./peso-muerto-rumano.js";
import * as flexiones from "./flexiones.js";
import * as estocadas from "./estocadas.js";
import * as dominadas from "./dominadas.js";
import * as pressBanca from "./press-banca.js";
import * as curl from "./curl.js";
import * as triceps from "./triceps.js";
import * as hipThrust from "./hip-thrust.js";
import * as fondos from "./fondos.js";
import * as pressMilitar from "./press-militar.js";
import * as remo from "./remo.js";
import * as abdominales from "./abdominales.js";
import * as movilidad from "./movilidad.js";
import * as yoga from "./yoga.js";
import { conBrazos } from "./geometria.js";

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
    icono: { caja: "0 0 64 44", trazos: '<circle cx="54" cy="10" r="6"/><path d="M48 15L6 26M46 17l3 16M4 38h56"/>' },
    pasoClave: 1,
    pasos: [
      "Apoyá las manos en el piso un poco más abiertas que los hombros, justo debajo de ellos.",
      "Estirá las piernas y apoyá las puntas de los pies: el cuerpo en línea recta de la cabeza a los talones.",
      "Apretá el abdomen y los glúteos, y mirá al piso un poco adelante de las manos.",
      "Bajá doblando los codos, pegados al cuerpo (a unos 45°), hasta que el pecho quede cerca del piso.",
      "Empujá el piso hasta estirar los brazos, sin perder la línea del cuerpo.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados: eso se ve de frente o desde arriba, no de costado. Si las hacés con las rodillas apoyadas, elegí «Flexiones con rodillas».",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Para las flexiones, el celular más bajo: a unos 30-50 cm del piso, de costado."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que bajes doblando los codos.",
    problemas: flexiones.PROBLEMAS,
    analizar: (cuadros) => flexiones.analizarFlexiones(conBrazos(cuadros)),
  },
  estocadas: {
    nombre: "Estocadas",
    resumen: "Profundidad · paso · torso",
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
    analizar: (cuadros) => dominadas.analizarDominadas(conBrazos(cuadros)),
  },
  pressBanca: {
    nombre: "Press de banca",
    resumen: "Pecho · bloqueo · cola",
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
    analizar: (cuadros) => pressMilitar.analizarPressMilitar(conBrazos(cuadros)),
  },
  curl: {
    nombre: "Curl de bíceps",
    resumen: "Balanceo · codo · recorrido",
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
    analizar: (cuadros) => curl.analizarCurl(conBrazos(cuadros)),
  },
  hipThrust: {
    nombre: "Hip thrust",
    resumen: "Cadera · pies · bajada",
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
    icono: { caja: "0 0 64 44", trazos: '<circle cx="54" cy="18" r="5"/><path d="M6 36l42-14M47 23v13h10M4 40h56"/>' },
    // Se queda quieta: no hay repeticiones, se mide cuánto aguantás.
    isometrico: true,
    tuPostura: "Tu plancha",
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

  // ─── Movilidad (personas mayores) ───
  fondos: {
    nombre: "Fondos en paralelas",
    resumen: "Profundidad · brazos · tronco",
    icono: { caja: "0 0 60 64", trazos: '<circle cx="30" cy="8" r="5"/><path d="M30 14v20l-6 10 8 6M30 16l-6 10 8 4M12 30h36M14 30v32M46 30v32"/>' },
    pasoClave: 3,
    pasos: [
      "Agarrá las barras paralelas y subí con los brazos estirados, los hombros hacia atrás y abajo, lejos de las orejas.",
      "Doblá un poco las rodillas y cruzá los pies, con la mirada al frente y abajo.",
      "Bajá doblando los codos, con el tronco apenas inclinado hacia adelante, hasta que los hombros queden un poco por debajo de los codos.",
      "No bajes más que eso: más abajo se cargan mucho los hombros.",
      "Empujá hasta estirar los brazos del todo, sin trabar de golpe los codos.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados ni si los hombros se suben hacia las orejas: eso se ve de frente. Si te duelen los hombros, pará.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular de costado, a la altura de las barras: que se vean los hombros, los codos y las manos."],
    sinRepeticiones: "Revisá que se vea el cuerpo de costado, con los brazos a la vista, y que bajes doblando los codos.",
    problemas: fondos.PROBLEMAS,
    analizar: (cuadros) => fondos.analizarFondos(conBrazos(cuadros)),
  },
  pararseSilla: {
    nombre: "Pararse de la silla",
    resumen: "Pararte del todo · sentarte despacio",
    icono: { caja: "0 0 60 64", trazos: '<circle cx="34" cy="9" r="6"/><path d="M33 17l-3 18 12 2 2 20M30 35l-14 0M10 37v24M10 37V14"/>' },
    pasoClave: 3,
    pasos: [
      "Usá una silla firme, sin rueditas, apoyada contra la pared. Si te cuesta el equilibrio, que haya alguien cerca.",
      "Sentate en el medio de la silla, con la espalda derecha y los pies apoyados, un poco por detrás de las rodillas.",
      "Cruzá los brazos sobre el pecho. Si todavía no podés, apoyá las manos en los apoyabrazos o en los muslos.",
      "Inclinate un poco hacia adelante y parate del todo, con las rodillas y la cadera estiradas.",
      "Sentate despacio hasta apoyar la cola. Repetí unas 10 veces, sin aguantar la respiración.",
    ],
    noRevisamos: "Si la silla se mueve o si las rodillas se van hacia adentro (eso se ve de frente). Si sentís mareo, dolor en el pecho o falta de aire, pará y consultá a tu médico.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [
      "Que se vea la silla y todo tu cuerpo, de la cabeza a los pies, sentado y parado.",
      "Para la prueba de 30 segundos: brazos cruzados, empezá sentado y pedile a alguien que te avise cuando pasen 30 segundos. Grabá un poco más.",
    ],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado y que empieces sentado en la silla.",
    problemas: movilidad.pararse.PROBLEMAS,
    analizar: movilidad.pararse.analizar,
  },
  talones: {
    nombre: "Puntas de pie",
    resumen: "Altura · rodillas · bajada",
    icono: { caja: "0 0 60 64", trazos: '<circle cx="26" cy="8" r="6"/><path d="M26 15v22l1 18-3 6h8M26 22l16 6M44 20v42"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho frente al respaldo de una silla firme, con los pies separados al ancho de los hombros.",
      "Agarrate del respaldo con las dos manos. Cuando estés más firme, probá con una sola y después sin manos.",
      "Subí en puntas de pie despacio, todo lo que puedas sin dolor, con las rodillas estiradas.",
      "Bajá los talones despacio hasta apoyarlos.",
      "Repetí unas 10 veces, sin aguantar la respiración.",
    ],
    noRevisamos: "Si te apoyás en los dedos o hacia afuera del pie: eso se ve de frente o de cerca. Si sentís mareo o dolor, pará.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Que se vean bien los pies: el celular a la altura de las rodillas, a 2 o 3 metros."],
    sinRepeticiones: "Revisá que se vean bien los pies de costado y que subas los talones del piso.",
    problemas: movilidad.talones.PROBLEMAS,
    analizar: movilidad.talones.analizar,
  },
  puenteGluteos: {
    nombre: "Puente de glúteos",
    resumen: "Cadera arriba · sin arquear · bajada",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="9" cy="35" r="5"/><path d="M14 38l20-14 12 2 4 12h6M4 41h56"/>' },
    pasoClave: 2,
    pasos: [
      "Acostate boca arriba en una colchoneta, con los brazos al costado del cuerpo.",
      "Doblá las rodillas y apoyá los pies en el piso, al ancho de la cadera y cerca de la cola.",
      "Apretá los glúteos, empujá con los talones y subí la cadera hasta que los hombros, la cadera y las rodillas queden en una línea.",
      "Quedate un momento arriba, sin arquear la espalda: los omóplatos siguen apoyados.",
      "Bajá despacio. Repetí unas 15 veces, respirando normal.",
    ],
    noRevisamos: "Si las rodillas se abren o se juntan (eso se ve de frente). Si te duele la espalda, subí menos y apretá el abdomen; si sigue, pará.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso, de costado: que entren los hombros, la cadera y los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, acostado boca arriba, y que subas la cadera en cada repetición.",
    problemas: movilidad.puente.PROBLEMAS,
    analizar: movilidad.puente.analizar,
  },
  marcha: {
    nombre: "Marcha en el lugar",
    resumen: "Rodillas arriba · cuerpo derecho",
    icono: { caja: "0 0 60 64", trazos: '<circle cx="30" cy="8" r="6"/><path d="M30 15v22l-1 24M30 37h12v16M30 20l-8 12M30 20l8 12M18 62h24"/>' },
    pasoClave: 2,
    pasos: [
      "Parate con una silla firme adelante y una pared atrás (o en un rincón), para agarrarte si perdés el equilibrio.",
      "Los pies un poco separados, los brazos al costado y la mirada adelante.",
      "Marchá en el lugar subiendo las rodillas hacia el techo, una y otra, sin apurarte.",
      "Mantené el cuerpo derecho: no te tires hacia atrás para subir la rodilla.",
      "Hacé unos 20 pasos, dos veces por día. De a poco, llegá a 30.",
    ],
    noRevisamos: "Si los pies se cruzan o si te apoyás en la silla: eso se ve de frente. Si sentís mareo, pará y sentate.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a 2 o 3 metros: que se vea todo el cuerpo y las dos piernas."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado y que subas las rodillas al marchar.",
    problemas: movilidad.marcha.PROBLEMAS,
    analizar: movilidad.marcha.analizar,
  },

  // ─── Yoga ───
  sillaYoga: {
    nombre: "Postura de la silla",
    resumen: "Utkatasana · rodillas · tronco",
    icono: { caja: "0 0 60 64", trazos: '<path d="M30 4l6 12"/><circle cx="34" cy="22" r="5"/><path d="M33 28L22 42l14 4-4 14M33 28l8-20"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Parate derecho con los pies juntos o al ancho de la cadera.",
      "Al tomar aire, llevá los brazos hacia arriba, al lado de las orejas (o juntá las manos frente al pecho).",
      "Al soltar el aire, doblá las rodillas y llevá la cadera hacia atrás y abajo, como si te sentaras.",
      "Mantené el peso en los talones y el pecho arriba, con el tronco apenas inclinado.",
      "Quedate unas 5 respiraciones lentas y subí al tomar aire.",
    ],
    noRevisamos: "Cómo ponés los brazos (arriba o con las manos en el pecho están bien) ni si las rodillas se abren hacia los costados: eso se ve de frente.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Empezá a grabar de pie, antes de bajar: así podemos ver si se despegan los talones."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, con las rodillas dobladas y quieto.",
    problemas: yoga.silla.PROBLEMAS,
    analizar: yoga.silla.analizar,
  },
  perroBocaAbajo: {
    nombre: "Perro boca abajo",
    resumen: "Cadera arriba · brazos y espalda",
    icono: { caja: "0 0 64 44", trazos: '<path d="M8 40l20-30 26 28"/><circle cx="50" cy="30" r="5"/><path d="M4 41h56"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Empezá en cuatro apoyos: las manos debajo de los hombros y las rodillas debajo de la cadera.",
      "Abrí bien los dedos de las manos y apoyá las puntas de los pies.",
      "Al soltar el aire, despegá las rodillas y llevá la cadera hacia arriba y atrás, formando una V invertida.",
      "Brazos y espalda en una línea, con la cabeza entre los brazos. Si te tiran las piernas, doblá las rodillas.",
      "No fuerces los talones al piso: con el tiempo bajan. Quedate unas 5 respiraciones.",
    ],
    noRevisamos: "La forma de la columna punto por punto: el modelo no tiene puntos en la espalda, así que miramos la línea de los brazos con el tronco. Tampoco las manos ni los dedos.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 50 cm del piso y a 2 o 3 metros, de costado: que entren las manos y los pies."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, con las manos y los pies en el piso y la cadera arriba.",
    problemas: yoga.perro.PROBLEMAS,
    analizar: yoga.perro.analizar,
  },
  guerrero: {
    nombre: "Guerrero I",
    resumen: "Virabhadrasana I · rodillas · tronco",
    icono: { caja: "0 0 64 64", trazos: '<circle cx="32" cy="15" r="5"/><path d="M30 2l2 7 2-7M32 21v17M32 38l14 2v18M32 38L14 58M10 61h44"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Desde de pie, dá un paso largo hacia atrás. El pie de atrás gira hacia afuera, a unos 45°.",
      "Mirá con la cadera y los hombros hacia adelante.",
      "Doblá la rodilla de adelante hasta dejarla arriba del tobillo, sin que lo pase, con la pierna de atrás estirada.",
      "Al tomar aire, llevá los brazos hacia arriba, con el tronco derecho y el mentón paralelo al piso.",
      "Quedate unas 5 respiraciones y cambiá de pierna.",
    ],
    noRevisamos: "Hacia dónde mira la cadera ni el ángulo del pie de atrás: eso se ve de frente o desde arriba. Tampoco los brazos.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a 2 o 3 metros: que entren los dos pies, el de adelante y el de atrás."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, con una pierna adelante doblada y la otra atrás.",
    problemas: yoga.guerrero.PROBLEMAS,
    analizar: yoga.guerrero.analizar,
  },
  cobra: {
    nombre: "Cobra",
    resumen: "Bhujangasana · cadera · codos · cuello",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="48" cy="12" r="5"/><path d="M44 18L30 38H6M44 18l2 12-4 8M4 41h56"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Acostate boca abajo, con los pies al ancho de la cadera y los empeines apoyados.",
      "Apoyá las manos debajo de los hombros o un poco más adelante, con los codos pegados al cuerpo.",
      "Al tomar aire, empujá con las manos y subí el pecho, con la cadera y los muslos en el piso y los codos un poco doblados.",
      "Hombros lejos de las orejas y la nuca larga: mirá adelante y un poco abajo, sin tirar la cabeza hacia atrás.",
      "Si sentís la zona lumbar apretada, subí menos. Quedate unas 5 respiraciones y bajá despacio.",
    ],
    noRevisamos: "La forma de la columna punto por punto (el modelo no tiene puntos en la espalda) ni si los glúteos están relajados.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso y a 2 o 3 metros, de costado: que entren la cabeza y los pies."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, boca abajo y con el pecho arriba.",
    problemas: yoga.cobra.PROBLEMAS,
    analizar: yoga.cobra.analizar,
  },
  sentadillaGoblet: {
    nombre: "Sentadilla goblet",
    resumen: "Con mancuerna · profundidad · tronco",
    icono: { caja: "0 0 54 64", trazos: '<circle cx="31" cy="9" r="6"/><path d="M30 17l-6 18 12 6-4 18M24 35l-9 22M30 22l8 4"/><rect x="36" y="22" width="7" height="7" rx="2"/>' },
    pasoClave: 3,
    pasos: [
      "Agarrá una mancuerna (o una pesa rusa) con las dos manos, pegada al pecho, con los codos abajo.",
      "Pies un poco más abiertos que los hombros, las puntas apenas hacia afuera.",
      "Bajá llevando la cadera hacia atrás y abajo, con el pecho arriba y la pesa pegada al cuerpo.",
      "Bajá hasta que los muslos queden paralelos al piso o un poco más, con los talones apoyados.",
      "Subí empujando el piso con los talones, hasta quedar derecho.",
    ],
    noRevisamos: "Las rodillas que se van hacia adentro: eso se ve de frente, no de costado.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Con la pesa adelante del pecho, que el celular quede bien de costado: así se ven la cadera y las rodillas."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado y que bajes al menos hasta la mitad.",
    problemas: sentadilla.PROBLEMAS,
    analizar: sentadilla.analizarSentadilla,
  },
  pesoMuertoRumano: {
    nombre: "Peso muerto rumano",
    resumen: "Cadera atrás · rodillas · barra pegada",
    icono: { caja: "0 0 60 64", trazos: '<circle cx="44" cy="15" r="6"/><path d="M38 20L20 30l2 14-2 16M38 22l-2 22M28 44h16"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho con la barra (o dos mancuernas) en las manos, frente a los muslos, con los pies al ancho de la cadera.",
      "Doblá apenas las rodillas y dejalas así todo el movimiento.",
      "Llevá la cadera hacia atrás y bajá la barra pegada a las piernas, con la espalda derecha.",
      "Pará cuando sientas que se estira la parte de atrás del muslo, más o menos a media tibia.",
      "Subí empujando la cadera hacia adelante, apretando los glúteos, hasta quedar derecho.",
    ],
    noRevisamos: "Si la espalda se redondea: el modelo no tiene puntos en la columna y no lo puede medir. Mantenela derecha, mirando un poco adelante del piso.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a la altura de la cadera: que se vean las manos y la barra todo el tiempo."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con las manos a la vista, y que lleves la cadera hacia atrás.",
    problemas: pesoMuertoRumano.PROBLEMAS,
    analizar: pesoMuertoRumano.analizarRumano,
  },
  bulgara: {
    nombre: "Sentadilla búlgara",
    resumen: "Un pie en el banco · profundidad · torso",
    icono: { caja: "0 0 64 64", trazos: '<circle cx="30" cy="9" r="6"/><path d="M29 16l-1 20M28 36l12 8-2 16M28 36l-10 12 8 0M20 50h16M20 50v12M36 50v12"/>' },
    pasoClave: 2,
    pasos: [
      "Parate a un paso largo delante de un banco o una silla firme, de espaldas a él.",
      "Apoyá el empeine del pie de atrás en el banco, con el pie de adelante bien plantado.",
      "Bajá la cadera recto hacia abajo hasta que el muslo de adelante quede más o menos paralelo al piso.",
      "Pecho arriba y el peso sobre la pierna de adelante, con la rodilla en línea con el pie.",
      "Empujá con el talón de adelante para subir. Hacé todas con una pierna y cambiá.",
    ],
    noRevisamos: "Si la rodilla de adelante se va hacia adentro: eso se ve de frente, no de costado. Si perdés el equilibrio, apoyá una mano en la pared.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Que entren el banco y el pie de adelante: el celular de costado, a 2 o 3 metros."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con las dos piernas, y que bajes doblando la rodilla de adelante.",
    problemas: estocadas.bulgara.PROBLEMAS,
    analizar: estocadas.bulgara.analizar,
  },
  fondosBanco: {
    nombre: "Fondos en banco",
    resumen: "Codos a 90° · brazos · tronco",
    icono: { caja: "0 0 64 52", trazos: '<circle cx="18" cy="10" r="5"/><path d="M18 16v14l20 0 12 10M18 18l-6 8 0 6M6 32h14M8 32v18"/>' },
    pasoClave: 2,
    pasos: [
      "Sentate en el borde de un banco o una silla firme y apoyá las manos a los costados de la cola, con los dedos hacia adelante.",
      "Adelantá la cola fuera del banco y estirá las piernas (o doblalas, que es más fácil), con los talones apoyados.",
      "Bajá doblando los codos hacia atrás hasta que queden en ángulo recto, con la espalda cerca del banco.",
      "Hombros lejos de las orejas y el tronco derecho, sin inclinarte hacia adelante.",
      "Empujá con las manos hasta estirar los brazos, sin trabar de golpe los codos.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados: eso se ve de frente. Si te duelen los hombros, bajá menos o pará.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a la altura del banco: que se vean los hombros, los codos y las manos."],
    sinRepeticiones: "Revisá que se vea el cuerpo de costado, con los brazos a la vista, y que bajes doblando los codos.",
    problemas: fondos.banco.PROBLEMAS,
    analizar: (cuadros) => fondos.banco.analizar(conBrazos(cuadros)),
  },
  extensionRodilla: {
    nombre: "Estirar la rodilla sentado",
    resumen: "Pierna estirada · bajada lenta",
    icono: { caja: "0 0 64 64", trazos: '<circle cx="22" cy="9" r="6"/><path d="M22 17l-2 18 14 0 18-4M20 35l12 2 0 20M10 37v24M10 37V14"/>' },
    pasoClave: 2,
    pasos: [
      "Sentate derecho en una silla firme, con la espalda apoyada y los dos pies en el piso.",
      "Agarrate del asiento con las manos.",
      "Estirá una pierna hacia adelante, todo lo que puedas, y quedate 2 o 3 segundos arriba.",
      "Bajá el pie despacio, contando hasta 4 o 5, sin tirarte hacia atrás.",
      "Hacé 10 con una pierna y 10 con la otra. Cuando sea fácil, podés sumar una tobillera con peso.",
    ],
    noRevisamos: "Si la pierna se va hacia un costado: eso se ve de frente. Si sentís dolor en la rodilla, estirala menos.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: [
      "De costado, con la pierna que trabaja del lado del celular: que se vean la silla, la cadera y el pie.",
      "Grabá una pierna por video.",
    ],
    sinRepeticiones: "Revisá que se vea el cuerpo de costado, sentado en la silla, y que estires la rodilla en cada repetición.",
    problemas: movilidad.extensionRodilla.PROBLEMAS,
    analizar: movilidad.extensionRodilla.analizar,
  },
  flexionRodilla: {
    nombre: "Doblar la rodilla de pie",
    resumen: "Talón a la cola · muslo quieto",
    icono: { caja: "0 0 60 64", trazos: '<circle cx="26" cy="8" r="6"/><path d="M26 15v22l1 24M26 37l-1 12 -10 -6M26 22l16 6M44 20v42"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho frente al respaldo de una silla firme y agarrate con las dos manos.",
      "Los pies un poco separados y el peso sobre una pierna.",
      "Doblá la otra rodilla y llevá el talón hacia la cola, con el muslo apuntando al piso.",
      "Bajá el pie despacio, contando hasta 4, hasta apoyarlo.",
      "Hacé 10 con una pierna y 10 con la otra, sin aguantar la respiración.",
    ],
    noRevisamos: "Si la cadera se va hacia un costado: eso se ve de frente. Si sentís mareo o dolor, pará.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a 2 o 3 metros: que se vean las dos piernas de la cadera a los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado y que lleves el talón hacia la cola.",
    problemas: movilidad.flexionRodilla.PROBLEMAS,
    analizar: movilidad.flexionRodilla.analizar,
  },
  nino: {
    nombre: "Postura del niño",
    resumen: "Balasana · cola a los talones · descanso",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="44" cy="34" r="5"/><path d="M18 30l20 2M18 30l-4 10h12M38 34l18 6M4 41h56"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Arrodillate en una colchoneta, con los dedos gordos de los pies juntos y las rodillas al ancho de la cadera o un poco más.",
      "Al soltar el aire, llevá la cola hacia los talones.",
      "Dejá caer el pecho entre los muslos y apoyá la frente en el piso, en un bloque o en una manta.",
      "Estirá los brazos adelante o dejalos al costado del cuerpo, con los hombros sueltos.",
      "Respirá tranquilo, de 30 segundos a unos minutos. Para salir, subí despacio desde la cadera.",
    ],
    noRevisamos: "Cuánto se abren las rodillas (eso se ve de frente) ni la forma de la espalda. Si te molestan las rodillas, poné una manta doblada atrás de ellas.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso y a 2 o 3 metros, de costado: que entren la cabeza y los pies."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, de rodillas y con el pecho hacia el piso.",
    problemas: yoga.nino.PROBLEMAS,
    analizar: yoga.nino.analizar,
  },
  puenteYoga: {
    nombre: "Puente",
    resumen: "Setu Bandha · cadera en línea · pies cerca",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="9" cy="37" r="5"/><path d="M14 38l18-16 14 2 4 14h6M14 40l10 0M4 41h56"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Acostate boca arriba, con las rodillas dobladas y los pies apoyados al ancho de la cadera, los talones cerca de la cola.",
      "Los brazos al costado del cuerpo, con las palmas hacia abajo.",
      "Al soltar el aire, empujá con los pies y subí la cadera hasta que los hombros, la cadera y las rodillas queden en una línea.",
      "Dejá el cuello largo, con su curva natural, y no gires la cabeza mientras estés arriba.",
      "Quedate de 30 segundos a 1 minuto respirando. Bajá despacio, vértebra por vértebra.",
    ],
    noRevisamos: "Si las rodillas se abren o se juntan (eso se ve de frente). Si tenés una lesión de cuello o de hombro, mejor no la hagas sin consultar.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso, de costado: que entren los hombros, la cadera y los pies."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, boca arriba y con la cadera arriba.",
    problemas: yoga.puente.PROBLEMAS,
    analizar: yoga.puente.analizar,
  },

  // ─── 1.39: once más, con los análisis que ya había y tres nuevos ───
  curlMartillo: {
    nombre: "Curl martillo",
    resumen: "Palmas enfrentadas · codo · balanceo",
    icono: { caja: "0 0 48 64", trazos: '<circle cx="24" cy="8" r="6"/><path d="M24 15v24l-5 22M24 39l5 22M24 18v14l9-9"/><path d="M30 17l6 6"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho con una mancuerna en cada mano, los brazos estirados y las palmas mirándose, como si agarraras un martillo.",
      "Pegá los codos al costado del cuerpo y apretá el abdomen.",
      "Subí doblando solo los codos, con las palmas siempre enfrentadas, hasta que el antebrazo quede casi vertical.",
      "Bajá despacio hasta estirar los brazos por completo.",
      "Podés subir los dos brazos juntos o alternarlos, sin balancear el torso.",
    ],
    noRevisamos: "Si la palma gira (eso se ve de frente) ni si un brazo trabaja más que el otro: de costado se ve bien solo el brazo del lado de la cámara.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Que el brazo del lado de la cámara no quede tapado por el cuerpo."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con el brazo del lado de la cámara a la vista, y que subas doblando los codos.",
    problemas: curl.PROBLEMAS,
    analizar: (cuadros) => curl.analizarCurl(conBrazos(cuadros)),
  },
  tricepsCabeza: {
    nombre: "Tríceps por encima de la cabeza",
    resumen: "Codos al techo · recorrido · espalda",
    icono: { caja: "0 0 48 64", trazos: '<circle cx="22" cy="20" r="6"/><path d="M22 27v14l-4 20M22 41l4 20M22 28l4-20 -8 -2"/><circle cx="15" cy="6" r="3"/>' },
    pasoClave: 2,
    pasos: [
      "Parate (o sentate con la espalda apoyada) y agarrá una mancuerna con las dos manos por debajo del disco de arriba.",
      "Subila con los brazos estirados por encima de la cabeza, con los codos cerca de las orejas.",
      "Bajá la pesa detrás de la cabeza doblando solo los codos, que siguen apuntando al techo, hasta que queden a 90° o un poco más.",
      "Subí estirando los brazos, sin arquear la espalda.",
      "Abdomen y glúteos firmes durante toda la serie. Empezá con poco peso: el hombro trabaja en una posición exigente.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados: eso se ve de frente, no de costado. Si te duele el hombro, probá con menos peso o pará.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a la altura del pecho: que se vean la pesa arriba y el codo todo el tiempo."],
    sinRepeticiones: "Revisá que se vea el cuerpo de costado, con los brazos por encima de la cabeza, y que bajes la pesa doblando los codos.",
    problemas: triceps.PROBLEMAS,
    analizar: (cuadros) => triceps.analizarTriceps(conBrazos(cuadros)),
  },
  zancadaAtras: {
    nombre: "Estocada hacia atrás",
    resumen: "Paso atrás · profundidad · torso",
    icono: { caja: "0 0 64 64", trazos: '<circle cx="38" cy="9" r="6"/><path d="M37 16l-1 20M36 36l12 8-2 16M36 36l-14 12-14 2M30 24l-8 0"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho, con los pies al ancho de la cadera. Podés tener una mancuerna en cada mano.",
      "Dá un paso largo hacia atrás y apoyá la punta del pie de atrás.",
      "Bajá la cadera recto hacia abajo hasta que la rodilla de atrás quede cerca del piso, con las dos rodillas a unos 90°.",
      "Mantené el torso derecho y el peso en el pie de adelante, que no se mueve.",
      "Empujá con el talón de adelante y volvé a juntar los pies. Alterná las piernas.",
    ],
    noRevisamos: "Si la rodilla de adelante se va hacia adentro: eso se ve de frente, no de costado.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["Dejá lugar atrás para el paso: el celular de costado, a 2 o 3 metros, con los dos pies adentro del cuadro."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con las dos piernas, y que bajes la rodilla de atrás hacia el piso.",
    problemas: estocadas.atras.PROBLEMAS,
    analizar: estocadas.atras.analizar,
  },
  flexionesRodillas: {
    nombre: "Flexiones con rodillas",
    resumen: "Rodillas apoyadas · línea · codos",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="54" cy="14" r="6"/><path d="M48 19L20 30l-12 8M46 21l3 15M4 40h56"/>' },
    pasoClave: 1,
    pasos: [
      "Apoyá las manos en el piso un poco más abiertas que los hombros, justo debajo de ellos.",
      "Apoyá las rodillas atrás (sobre una manta si te molestan): el cuerpo en línea recta de la cabeza a las rodillas.",
      "Apretá el abdomen y los glúteos, y mirá al piso un poco adelante de las manos.",
      "Bajá doblando los codos, pegados al cuerpo (a unos 45°), hasta que el pecho quede cerca del piso.",
      "Empujá el piso hasta estirar los brazos, sin perder la línea. Es el paso antes de las flexiones completas.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados: eso se ve de frente o desde arriba, no de costado.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso, de costado: que entren la cabeza y las rodillas."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que bajes doblando los codos.",
    problemas: flexiones.rodillas.PROBLEMAS,
    analizar: (cuadros) => flexiones.rodillas.analizar(conBrazos(cuadros)),
  },
  flexionesInclinadas: {
    nombre: "Flexiones inclinadas",
    resumen: "Manos en un banco · línea · codos",
    icono: { caja: "0 0 64 52", trazos: '<circle cx="50" cy="10" r="6"/><path d="M45 15L8 40M44 17l4 12M38 29h22M40 29v20M58 29v20M4 48h56"/>' },
    pasoClave: 1,
    pasos: [
      "Apoyá las manos en el borde de un banco, una mesada o una silla firme contra la pared, un poco más abiertas que los hombros.",
      "Llevá los pies atrás hasta que el cuerpo quede en línea recta de la cabeza a los talones.",
      "Apretá el abdomen y los glúteos.",
      "Bajá doblando los codos, pegados al cuerpo, hasta que el pecho quede cerca del borde.",
      "Empujá hasta estirar los brazos. Cuanto más alto el apoyo, más fácil: bajalo de a poco.",
    ],
    noRevisamos: "Si los codos se abren hacia los costados: eso se ve de frente. Revisá que el apoyo no se mueva antes de empezar.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a la altura del apoyo: que entren las manos, la cabeza y los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos a la vista, y que bajes doblando los codos.",
    problemas: flexiones.inclinadas.PROBLEMAS,
    analizar: (cuadros) => flexiones.inclinadas.analizar(conBrazos(cuadros)),
  },
  dominadasSupinas: {
    nombre: "Dominadas supinas",
    resumen: "Palmas hacia vos · barbilla · balanceo",
    icono: { caja: "0 0 56 64", trazos: '<path d="M4 5h48M22 5l3 14M34 5l-3 14"/><circle cx="28" cy="20" r="6"/><path d="M28 27v16l-2 17"/>' },
    pasoClave: 2,
    pasos: [
      "Agarrá la barra con las palmas hacia vos, las manos al ancho de los hombros.",
      "Colgate con los brazos estirados, las piernas juntas y el abdomen firme. Bajá los hombros, lejos de las orejas.",
      "Subí llevando el pecho hacia la barra hasta que el mentón la pase, sin patear ni balancearte.",
      "Bajá despacio, controlando, hasta estirar los brazos por completo.",
      "Suelen salir más fáciles que las de palmas hacia adelante: el bíceps ayuda más.",
    ],
    noRevisamos: "Si los hombros se suben hacia las orejas: de costado el modelo no lo distingue bien. Empezá cada repetición bajando los hombros.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular un poco más lejos (3 a 4 metros): que se vean la barra, las manos y los pies."],
    sinRepeticiones: "Revisá que se vea todo el cuerpo de costado, con los brazos y la barra a la vista, y que subas doblando los codos.",
    problemas: dominadas.PROBLEMAS,
    analizar: (cuadros) => dominadas.analizarDominadas(conBrazos(cuadros)),
  },
  curlSentado: {
    nombre: "Doblar los brazos sentado",
    resumen: "Con poco peso · codos quietos",
    icono: { caja: "0 0 60 64", trazos: '<circle cx="22" cy="9" r="6"/><path d="M22 17v18h14v24M22 20v13l9-8M10 37v24M10 37V14"/><circle cx="33" cy="23" r="3"/>' },
    pasoClave: 2,
    pasos: [
      "Sentate derecho en una silla firme sin apoyabrazos, con los pies apoyados y una pesa liviana (o una botella de agua) en cada mano.",
      "Los brazos estirados al costado del cuerpo y los codos pegados.",
      "Subí doblando los codos hasta que las manos lleguen cerca de los hombros, sin mover los codos de lugar.",
      "Bajá despacio, contando hasta 3, hasta estirar los brazos.",
      "Hacé 10, descansá y repetí. Respirá normal, sin aguantar el aire.",
    ],
    noRevisamos: "Las muñecas dobladas ni si un brazo trabaja más que el otro: de costado se ve bien solo el brazo del lado de la cámara. Si sentís dolor, pará.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a 2 metros: que se vean la silla y el brazo del lado de la cámara."],
    sinRepeticiones: "Revisá que se vea el cuerpo de costado, sentado, con el brazo a la vista, y que subas doblando los codos.",
    problemas: curl.PROBLEMAS,
    analizar: (cuadros) => curl.analizarCurl(conBrazos(cuadros)),
  },
  brazosArriba: {
    nombre: "Subir los brazos al frente",
    resumen: "Hombros · brazos estirados · espalda quieta",
    icono: { caja: "0 0 48 64", trazos: '<circle cx="24" cy="15" r="6"/><path d="M24 22v20l-4 20M24 42l4 20M24 24l6-20M24 24l14-4"/>' },
    pasoClave: 2,
    pasos: [
      "Parate derecho, con los pies un poco separados y una silla firme cerca. También se puede hacer sentado.",
      "Los brazos estirados al costado del cuerpo, con los pulgares hacia adelante.",
      "Subí los brazos por adelante, estirados, hasta que queden cerca de las orejas o hasta donde llegues sin dolor.",
      "Mantené la espalda quieta: que suban los brazos, no que se vaya el tronco hacia atrás.",
      "Bajá despacio, contando hasta 4. Hacé 10.",
    ],
    noRevisamos: "Si un brazo sube más que el otro: de costado se ve bien solo el del lado de la cámara. Si te duele el hombro, subí menos.",
    orientacion: "vertical", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["De costado, a 2 o 3 metros: que se vea todo el cuerpo y el brazo del lado de la cámara."],
    sinRepeticiones: "Revisá que se vea el cuerpo de costado, con el brazo a la vista, y que subas los brazos por adelante.",
    problemas: movilidad.brazosArriba.PROBLEMAS,
    analizar: movilidad.brazosArriba.analizar,
  },
  planchaAlta: {
    nombre: "Plancha alta",
    resumen: "Phalakasana · línea · tiempo",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="54" cy="12" r="5"/><path d="M6 36l42-18M47 19l1 17M4 40h56"/>' },
    isometrico: true,
    tuPostura: "Tu plancha",
    pasoClave: 2,
    pasos: [
      "Apoyá las manos en el piso justo debajo de los hombros, con los dedos abiertos.",
      "Llevá los pies atrás, uno y después el otro, apoyando las puntas.",
      "El cuerpo en línea recta de la cabeza a los talones: abdomen firme y la cola ni arriba ni abajo.",
      "Empujá el piso con las manos para que el pecho no se hunda entre los hombros. Mirá al piso un poco adelante.",
      "Quedate 5 respiraciones lentas. Para bajar, apoyá las rodillas.",
    ],
    noRevisamos: "Si la zona lumbar se arquea o las muñecas molestan: el modelo no lo mide. Si te duelen las muñecas, hacela apoyada en los antebrazos.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso y a 2 o 3 metros, de costado: que entren la cabeza y los pies."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, con las piernas estiradas y el cuerpo en línea.",
    problemas: abdominales.plancha.PROBLEMAS,
    analizar: abdominales.plancha.analizar,
  },
  pinza: {
    nombre: "Pinza sentada",
    resumen: "Paschimottanasana · desde la cadera",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="42" cy="18" r="5"/><path d="M18 38l20-16M18 38h40M38 23l10 12M4 40h56"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Sentate en el piso con las piernas estiradas adelante y juntas. Si la espalda se curva, sentate en el borde de una manta doblada.",
      "Al tomar aire, estirá la espalda hacia arriba.",
      "Al soltarlo, inclinate desde la cadera llevando el pecho hacia los pies, no la cabeza hacia las rodillas.",
      "Agarrá las piernas, los tobillos o los pies, donde llegues sin forzar. Podés doblar un poco las rodillas.",
      "Quedate de 30 segundos a 1 minuto respirando tranquilo. Para salir, subí despacio.",
    ],
    noRevisamos: "Si la espalda se redondea: el modelo no tiene puntos en la columna. Pensá en alargar el pecho hacia adelante. Si tenés una lesión de espalda baja, consultá antes.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso, de costado: que entren la cabeza, la cadera y los pies."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, sentado con las piernas adelante.",
    problemas: yoga.pinza.PROBLEMAS,
    analizar: yoga.pinza.analizar,
  },
  bote: {
    nombre: "Bote",
    resumen: "Navasana · equilibrio · V",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="20" cy="8" r="5"/><path d="M24 13l8 24 16-14 10 4M27 20l10 4M4 40h56"/>' },
    isometrico: true,
    tuPostura: "Tu postura",
    pasoClave: 2,
    pasos: [
      "Sentate en el piso con las rodillas dobladas y los pies apoyados. Agarrate de atrás de los muslos.",
      "Inclinate un poco hacia atrás con el pecho arriba, hasta apoyarte en los isquiones (los huesos de la cola).",
      "Despegá los pies del piso y subí las tibias hasta que queden paralelas al piso.",
      "Si te sentís firme, soltá las manos y estirá los brazos adelante. Más adelante, podés estirar las piernas.",
      "Quedate 5 respiraciones lentas, con el abdomen firme y sin aguantar el aire.",
    ],
    noRevisamos: "Si la espalda se redondea: el modelo no tiene puntos en la columna. Si tenés dolor de espalda baja, hacela con los pies apoyados o consultá antes.",
    orientacion: "horizontal", // cómo poner el celular: ver ORIENTACION
    consejosFilmacion: ["El celular bajo, a unos 30-50 cm del piso, de costado: que entren la cabeza y los pies."],
    sinRepeticiones: "No encontramos la postura sostenida más de 3 segundos. Revisá que se vea todo el cuerpo de costado, sentado con los pies despegados del piso.",
    problemas: yoga.bote.PROBLEMAS,
    analizar: yoga.bote.analizar,
  },
};

// Grupos de ejercicios con variantes: en el inicio se ven como una sola
// tarjeta y al tocarla se elige la variante. `detectar` dice qué variante
// parece el video, para avisar si no es la elegida.
export const GRUPOS = {
  remo: {
    nombre: "Remo",
    resumen: "3 formas",
    icono: { caja: "0 0 60 56", trazos: '<circle cx="45" cy="11" r="5"/><path d="M40 16L18 30l6 10-2 14M36 19l-4 12M26 31h14M10 54h40"/>' },
    intro: "Elegí cómo lo hacés. Si el video parece de otra forma, te avisamos.",
    noSeRevisan: "Por ahora no revisamos el remo con mancuerna a una mano ni el remo al mentón.",
    detectar: remo.detectarVariante,
  },
  abdominales: {
    nombre: "Abdominales",
    resumen: "5 variantes",
    icono: { caja: "0 0 64 44", trazos: '<circle cx="51" cy="14" r="6"/><path d="M30 38l14-16M30 38L18 22 8 38M44 22l-14 2M4 38h56"/>' },
    intro: "Elegí la variante. Si el video parece de otra, te avisamos.",
    noSeRevisan: "Las de giro (bicicleta, oblicuos, russian twist) no se ven de costado: por ahora no las revisamos.",
    detectar: abdominales.detectarVariante,
  },
};

// Disciplinas: las pestañas del inicio. Cada una lista sus ejercicios y
// grupos; un ejercicio puede estar en más de una (la sentadilla va en gym y
// en calistenia) y toma el color de la primera. Los colores se leen con
// texto oscuro encima (contraste de al menos 4,5 a 1).
export const DISCIPLINAS = {
  gym: {
    nombre: "Gym",
    descripcion: "Con barra, mancuernas y máquinas.",
    color: "#FF7A59",
    ejercicios: ["sentadilla", "pesoMuerto", "pressBanca", "pressMilitar", "remo", "curl", "hipThrust", "estocadas", "sentadillaGoblet", "pesoMuertoRumano", "curlMartillo", "tricepsCabeza", "zancadaAtras"],
  },
  calistenia: {
    nombre: "Calistenia",
    descripcion: "Con el peso de tu cuerpo.",
    color: "#FFB627",
    ejercicios: ["flexiones", "dominadas", "fondos", "abdominales", "sentadilla", "estocadas", "bulgara", "fondosBanco", "flexionesRodillas", "flexionesInclinadas", "dominadasSupinas"],
  },
  movilidad: {
    nombre: "Movilidad",
    descripcion: "Fuerza y equilibrio en casa, pensado para personas mayores.",
    color: "#34C9A0",
    ejercicios: ["pararseSilla", "talones", "puenteGluteos", "marcha", "extensionRodilla", "flexionRodilla", "curlSentado", "brazosArriba"],
  },
  yoga: {
    nombre: "Yoga",
    descripcion: "Posturas que se sostienen: miramos la alineación y el tiempo.",
    color: "#B49CFF",
    ejercicios: ["sillaYoga", "perroBocaAbajo", "guerrero", "cobra", "nino", "puenteYoga", "planchaAlta", "pinza", "bote"],
  },
};

// Cada ejercicio (y cada variante de un grupo) toma el color de la primera
// disciplina que lo lista.
for (const [id, d] of Object.entries(DISCIPLINAS)) {
  for (const clave of d.ejercicios) {
    const elegidos = GRUPOS[clave]
      ? [GRUPOS[clave], ...Object.values(EJERCICIOS).filter((e) => e.grupo === clave)]
      : [EJERCICIOS[clave]];
    for (const e of elegidos) {
      if (!e.disciplina) { e.disciplina = id; e.color = d.color; }
    }
  }
}
