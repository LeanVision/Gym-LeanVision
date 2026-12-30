// El kine: la mascota de Movete Bien. Un personaje (no un profesional) dibujado en SVG
// (cabeza pelada, bigote, ambo azul, silbato y planilla) que se mueve con CSS:
// respira, parpadea, levanta el pulgar y festeja. Da un consejo por día según
// lo que toca hoy y lo que la persona marcó en su perfil.
// 1.28: además habla (mueve la boca y las cejas), piensa (mira para arriba con
// puntitos), guiña un ojo, festeja con papelitos, entra con un saltito y
// reacciona cuando lo tocás. Acompaña en más pantallas: las preguntas, la
// semana, cómo filmar, mientras analiza y el resultado.
// 1.29: bigote en lugar de barba, y presenta la app la primera vez.
// 1.30: el recorrido dentro de la app, en lugar de la guía después de las preguntas.

const PIEL = "#EBAE82";
const PIEL_SOMBRA = "#D38E62";
const PELO = "#3A2A22";
const AMBO = "#1F3A5F";
const CELESTE = "#5BC8F5";

const CONFETI = ["#FF7A59", "#2FC79A", "#FFC542", "#5BC8F5", "#B58CFF"];

// estado: "" (quieto, solo respira y parpadea), "saluda", "festeja", "piensa"
// o "guina". habla: mueve la boca unos segundos. entra: aparece con un saltito.
export const ESTADOS = ["", "saluda", "festeja", "piensa", "guina"];
export function dibujo({ estado = "", titulo = "El kine", habla = false, entra = true } = {}) {
  const clases = ["kine", estado && `kine-${estado}`, habla && "kine-habla", entra && "kine-entra"].filter(Boolean).join(" ");
  return `<svg class="${clases}" viewBox="0 0 200 220" role="img" aria-label="${titulo}">
  <g class="kine-confeti" aria-hidden="true">${[[14, 8, 0], [44, 0, 1], [80, 14, 2], [122, 4, 3], [158, 12, 4], [188, 2, 0], [30, 30, 2], [172, 34, 1], [100, -6, 4], [64, 36, 3]]
    .map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="7" height="11" rx="1.5" fill="${CONFETI[c]}" style="--i: ${i}"/>`).join("")}</g>
  <g class="kine-todo">
    <path d="M26 220 C28 172 50 152 78 147 L122 147 C150 152 172 172 174 220 Z" fill="${AMBO}"/>
    <rect x="89" y="118" width="22" height="34" rx="6" fill="${PIEL_SOMBRA}"/>
    <path d="M82 147 L100 172 L118 147 Z" fill="${PIEL_SOMBRA}"/>
    <path d="M80 146 L100 175 L120 146" fill="none" stroke="${CELESTE}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="128" y="178" width="22" height="16" rx="3" fill="none" stroke="${CELESTE}" stroke-width="2.5"/>
    <path d="M135 189 l4 -6 l3 4 l4 -5" fill="none" stroke="${CELESTE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M84 150 Q90 176 98 192 M116 150 Q110 176 102 192" fill="none" stroke="${CELESTE}" stroke-width="4" stroke-linecap="round"/>
    <g class="kine-silbato">
      <rect x="92" y="190" width="17" height="10" rx="4" fill="#C9D2DA" stroke="#7F8B97" stroke-width="1.5"/>
      <circle cx="104" cy="195" r="2.2" fill="#7F8B97"/>
    </g>
    <g class="kine-cabeza">
      <ellipse cx="63" cy="80" rx="8" ry="11" fill="${PIEL_SOMBRA}"/>
      <ellipse cx="137" cy="80" rx="8" ry="11" fill="${PIEL_SOMBRA}"/>
      <ellipse cx="100" cy="74" rx="37" ry="47" fill="${PIEL}"/>
      <ellipse cx="86" cy="42" rx="13" ry="7" fill="#fff" opacity=".35"/>
      <g class="kine-boca-g">
        <path class="kine-boca" d="M86 101 Q100 116 114 101 Q100 105 86 101 Z" fill="#7A2E2E"/>
        <path d="M89 102 Q100 106 111 102 L110 105 Q100 109 90 105 Z" fill="#fff"/>
      </g>
      <path class="kine-bigote" d="M100 94 C95 88 85 88 79 95 C77 98 78 101 81 100 C87 96 94 96 100 99 C106 96 113 96 119 100 C122 101 123 98 121 95 C115 88 105 88 100 94 Z" fill="${PELO}"/>
      <ellipse cx="76" cy="84" rx="7" ry="4" fill="#E0735A" opacity=".25"/>
      <ellipse cx="124" cy="84" rx="7" ry="4" fill="#E0735A" opacity=".25"/>
      <g class="kine-cejas">
        <path d="M77 59 Q86 52 95 58 M105 58 Q114 52 123 59" fill="none" stroke="${PELO}" stroke-width="5" stroke-linecap="round"/>
      </g>
      <g class="kine-mirada"><g class="kine-ojos">
        <ellipse cx="86" cy="70" rx="5" ry="6" fill="#22180F"/>
        <circle cx="87.6" cy="68" r="1.6" fill="#fff"/>
        <g class="kine-ojo-der">
          <ellipse cx="114" cy="70" rx="5" ry="6" fill="#22180F"/>
          <circle cx="115.6" cy="68" r="1.6" fill="#fff"/>
        </g>
      </g></g>
      <path d="M100 72 Q95 85 101 88" fill="none" stroke="${PIEL_SOMBRA}" stroke-width="3" stroke-linecap="round"/>
    </g>
    <path d="M28 206 C22 190 28 172 46 160 L62 178 C52 186 48 196 46 208 Z" fill="${AMBO}"/>
    <path d="M33 196 L49 204" stroke="${CELESTE}" stroke-width="3" stroke-linecap="round"/>
    <path d="M34 188 L36 186 M35 182 h6 M38 179 v6" stroke="${CELESTE}" stroke-width="2.5" stroke-linecap="round"/>
    <g class="kine-pulgar">
      <path d="M41 194 L43 150" stroke="${PIEL}" stroke-width="16" stroke-linecap="round"/>
      <rect x="30" y="128" width="27" height="25" rx="9" fill="${PIEL}"/>
      <rect x="36" y="106" width="11" height="27" rx="5.5" fill="${PIEL}"/>
      <path d="M33 136 h12 M33 143 h12" stroke="${PIEL_SOMBRA}" stroke-width="2" stroke-linecap="round"/>
    </g>
    <path d="M172 214 C176 196 172 178 158 164 L140 178 C150 186 152 198 150 212 Z" fill="${AMBO}"/>
    <g class="kine-planilla" transform="rotate(8 152 182)">
      <rect x="128" y="148" width="48" height="62" rx="4" fill="#B07A45"/>
      <rect x="133" y="156" width="38" height="50" rx="1.5" fill="#fff"/>
      <rect x="144" y="150" width="16" height="9" rx="2" fill="#9AA4AE"/>
      ${[166, 180, 194].map((y) => `<path d="M137 ${y} l3 3 l5 -6" fill="none" stroke="#2FA866" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M149 ${y} h17" stroke="#C5CCD3" stroke-width="2.5" stroke-linecap="round"/>`).join("")}
    </g>
    <ellipse cx="134" cy="200" rx="10" ry="8.5" fill="${PIEL}"/>
  </g>
  <g class="kine-puntos" aria-hidden="true">
    <circle cx="150" cy="38" r="5" fill="${CELESTE}"/><circle cx="166" cy="24" r="6.5" fill="${CELESTE}"/><circle cx="185" cy="8" r="8" fill="${CELESTE}"/>
  </g>
</svg>`;
}

// La primera vez, antes de todo: qué es la app, en cuatro pasos.
export const PRESENTACION = [
  { titulo: "Movete bien", texto: "Soy el kine, tu guía en el celular. Te ayudo a entrenar con buena técnica y a cuidar tu cuerpo. Soy un personaje: no reemplazo a tu médico ni a tu kinesiólogo.", estado: "saluda" },
  { titulo: "Tu semana", texto: "Con lo que me contás te armo una semana de ejercicios: gym, calistenia, movilidad o yoga, o una mezcla.", estado: "guina" },
  { titulo: "Grabate", texto: "Apoyá el celular de costado, hacé la serie y te digo qué corregir. Tu video no sale del celular.", estado: "piensa" },
  { titulo: "Mirá cómo mejorás", texto: "Vas a ver tu técnica, tus logros y lo que ganás entrenando. Empecemos por conocerte.", estado: "festeja" },
];

// El recorrido de la primera vez, ya dentro de la app: el kine señala cada
// parte de Hoy y acompaña el primer ejercicio hasta el botón de grabar.
// objetivo es un selector; tocar: el paso sigue cuando tocan lo señalado.
export function recorrido({ nombre = "", recomendada = "", motivo = "", ejercicio = "" } = {}) {
  const pasos = [
    { pantalla: "inicio", objetivo: "#encabezado", titulo: "Esta sos vos", estado: "saluda",
      texto: `${nombre ? `Hola, ${nombre}. ` : ""}Esta es tu personita. Tocala cuando quieras para ver tu perfil y cambiar tus respuestas.` },
    { pantalla: "inicio", objetivo: "#hoy", titulo: recomendada ? `Arrancamos con ${recomendada}` : "Lo que toca hoy", estado: "guina",
      texto: `${motivo ? `${motivo} ` : ""}Acá ves los ejercicios del día, y se tildan cuando los hacés.` },
    { pantalla: "inicio", objetivo: "#pestanas-app", titulo: "Todo lo demás", estado: "",
      texto: "Abajo tenés tu semana completa, tu progreso y tu perfil." },
  ];
  if (!ejercicio) {
    pasos.push({ pantalla: "inicio", objetivo: "#hoy", titulo: "Probá un ejercicio", estado: "festeja",
      texto: "Tocá cualquier ejercicio y te muestro cómo se hace y cómo grabarte." });
    return pasos;
  }
  return [...pasos,
    { pantalla: "inicio", objetivo: ".hoy-ejercicio[data-ejercicio]", titulo: "Probá un ejercicio", estado: "saluda", tocar: true,
      texto: `Tocá ${ejercicio} y te muestro cómo se hace.` },
    { pantalla: "tutorial", objetivo: "#pasos", titulo: "La técnica", estado: "piensa",
      texto: "Primero leé los pasos. Son los mismos que reviso cuando te grabás." },
    { pantalla: "tutorial", objetivo: "#preparacion", titulo: "Cómo grabarte", estado: "",
      texto: "Acá te muestro en un videito dónde poner el celular. Miralo antes de tu primera serie." },
    { pantalla: "tutorial", objetivo: ".grabar", titulo: "Grabate", estado: "festeja",
      texto: "Cuando estés listo, tocá Grabar serie y hacé la serie. Te digo qué corregir, y el video no sale del celular." },
  ];
}

const GENERALES = [
  "Antes de cargar peso, hacé cinco minutos de entrada en calor.",
  "Mejor pocas repeticiones bien hechas que muchas a las apuradas.",
  "Grabate de costado y con todo el cuerpo en cuadro: así te puedo corregir mejor.",
  "Tomá agua antes, durante y después de entrenar.",
  "Respirá en cada repetición: no aguantes el aire.",
  "Dormir bien también es parte del entrenamiento.",
  "Cansancio es normal; dolor no. Si duele, pará.",
];

const POR_CUIDADO = {
  rodilla: "Con la rodilla, mirá que no se vaya hacia adentro cuando bajás.",
  espalda: "Para la espalda baja: espalda neutra y abdomen firme en cada repetición.",
  hombro: "Para el hombro: subí los brazos solo hasta donde no moleste.",
};


// Un consejo para hoy. Cambia una vez por día y depende de lo que toca y de
// los cuidados marcados. Devuelve { texto, estado } para el dibujo.
function opciones(perfil, prefs) {
  const lista = [...GENERALES];
  for (const c of prefs?.cuidados ?? []) if (POR_CUIDADO[c]) lista.push(POR_CUIDADO[c], POR_CUIDADO[c]);
  if (["60a74", "75a89", "90mas"].includes(perfil?.edad)) lista.push("Tené una silla o una pared cerca para el equilibrio.", "Tené una silla o una pared cerca para el equilibrio.");
  if (perfil?.experiencia === "empiezo") lista.push("Empezá con poco peso: primero la técnica, después la carga.");
  return lista;
}
const diaDelAno = (hoy) => Math.floor((hoy - new Date(hoy.getFullYear(), 0, 0)) / 864e5);

export function consejo({ perfil, prefs, dia, hechos = 0, total = 0, hoy = new Date() } = {}) {
  if (total > 0 && hechos >= total) return { texto: "¡Hoy ya está! Estirá cinco minutos y a descansar.", estado: "festeja" };
  if (dia && !dia.hoy) return { texto: "Hoy descansás. Una caminata de 20 minutos ayuda a recuperar.", estado: "" };
  const lista = opciones(perfil, prefs);
  return { texto: lista[diaDelAno(hoy) % lista.length], estado: hechos > 0 ? "saluda" : "" };
}

// Cuando lo tocás, otro consejo (el n-ésimo después del del día, sin repetir el
// que ya estaba a la vista mientras haya otros).
export function otroConsejo({ perfil, prefs, n = 1, hoy = new Date() } = {}) {
  const lista = [...new Set(opciones(perfil, prefs))];
  return lista[(diaDelAno(hoy) + n) % lista.length];
}

// Lo que dice en cada pregunta del perfil.
export const EN_PREGUNTA = {
  objetivo: "Ahora contame un poco de vos y te armo la semana.",
  edad: "Con la edad cuido cuánto exigirte y qué ejercicios proponerte.",
  experiencia: "Así arrancamos con la carga justa, ni de más ni de menos.",
  gustos: "Lo que te gusta es lo que vas a sostener en el tiempo.",
  lugar: "Así sé con qué contás para entrenar.",
  dias: "Mejor pocos días seguros que muchos a medias.",
};

// Sobre la semana: cuántos días van y cuántos faltan.
export function sobreLaSemana({ dias, hechos }) {
  if (!dias) return null;
  if (hechos >= dias) return { texto: "¡Semana completa! Descansá bien y el lunes arrancamos de nuevo.", estado: "festeja" };
  if (hechos > 0) return { texto: `Vas ${hechos} de ${dias} días esta semana. ¡Seguí así!`, estado: "saluda" };
  return { texto: `Esta semana son ${dias} días. Arrancá por el primero y vamos de a poco.`, estado: "" };
}

// Antes de grabar: un consejo para filmar (cambia según el día y el ejercicio).
const PARA_FILMAR = [
  "Apoyá el celular en algo firme, más o menos a la altura de tu cadera.",
  "Con 3 a 5 repeticiones me alcanza para corregirte.",
  "Si la ropa contrasta con la pared, te veo mejor.",
  "Mirá el paso marcado: es el que más importa en este ejercicio.",
  "Que entres entero en el cuadro, de la cabeza a los pies.",
];
export function paraFilmar({ ejercicio = "", hoy = new Date() } = {}) {
  return PARA_FILMAR[(diaDelAno(hoy) + ejercicio.length) % PARA_FILMAR.length];
}

// Mientras analiza el video: va diciendo qué mira.
export const MIENTRAS_ANALIZA = [
  "Miro tu video cuadro por cuadro…",
  "Busco el punto más bajo de cada repetición…",
  "Reviso rodillas, cadera, espalda y hombros…",
  "Cuento las repeticiones…",
  "Ya casi: preparo los consejos…",
];

// Después del análisis: cómo le fue, en una frase, y con qué cara.
export function sobreElResultado({ puntaje = null, repeticiones = 0, conErrores = 0, record = false, problema = "" } = {}) {
  if (!repeticiones) return { texto: "No llegué a ver repeticiones. Probá de costado y con todo el cuerpo en cuadro.", estado: "piensa" };
  if (record) return { texto: "¡Récord! Es tu mejor puntaje en este ejercicio.", estado: "festeja" };
  if (!conErrores) return { texto: "¡Impecable! No hay nada para corregir en esta serie.", estado: "festeja" };
  const foco = problema ? `«${problema}»` : "lo que te marco abajo";
  if (puntaje != null && puntaje >= 80) return { texto: `Muy bien. Ajustá ${foco} y la próxima sale todavía mejor.`, estado: "guina" };
  return { texto: `Vamos bien. Concentrate en ${foco}: abajo te explico cómo.`, estado: "saluda" };
}

// Cuando termina todos los ejercicios del día.
export function festejoDelDia({ ejercicios = 0, semanaCompleta = false } = {}) {
  const hechos = ejercicios === 1 ? "el ejercicio de hoy" : `los ${ejercicios} ejercicios de hoy`;
  return `Hiciste ${hechos}${semanaCompleta ? " y completaste la semana" : ""}. Estirá cinco minutos y a descansar.`;
}
