// "Cómo grabarte": un videito animado, en escenas, que muestra cómo poner el
// celular antes de grabar la serie. Reemplaza los tres recuadros y la pestaña
// "Cómo filmar" del tutorial (1.31).
//
// Cada escena tiene un texto que dice el kine y un dibujo SVG (viewBox de
// 320 × 200) que se anima solo con CSS. Las dos últimas llevan adentro del
// celular el muñequito haciendo el ejercicio (lo anima animacion.js).

export const DURACION = 3800; // ms por escena

const CELU = {
  vertical: { titulo: "Celular parado", texto: "Ponelo vertical: así entrás de la cabeza a los pies y ocupás más pantalla." },
  horizontal: { titulo: "Celular acostado", texto: "En este ejercicio el cuerpo queda a lo largo. Con el celular acostado entrás entero y más grande." },
};

/** Las escenas del videito, según cómo va el celular en el ejercicio. */
export function escenas({ orientacion = "vertical" } = {}) {
  const celu = CELU[orientacion] ?? CELU.vertical;
  return [
    { id: "celular", estado: "saluda", ...celu },
    { id: "altura", estado: "piensa", titulo: "Firme, a la altura de la cadera",
      texto: "Apoyalo en algo que no se mueva, o pedile a alguien que lo sostenga quieto." },
    { id: "costado", estado: "guina", titulo: "De costado, a 2 o 3 metros",
      texto: "Que el celular te vea de perfil. En diagonal también sirve; de frente, peor." },
    { id: "cuadro", estado: "", titulo: "Entero en el cuadro",
      texto: "De la cabeza a los pies durante toda la serie, solo vos y con buena luz." },
    { id: "grabar", estado: "festeja", titulo: "Grabá la serie",
      texto: "Tocá Grabar serie y hacé entre 3 y 10 repeticiones. Te voy contando y avisando qué corregir. El video no sale del celular." },
  ];
}

// Pantalla del celular grande de las dos últimas escenas.
const PANTALLA = {
  vertical: { x: 108, y: 6, w: 104, h: 188 },
  horizontal: { x: 50, y: 36, w: 220, h: 128 },
};

function celularGrande(orientacion, extra = "") {
  const p = PANTALLA[orientacion] ?? PANTALLA.vertical;
  const m = 8; // marco
  return `
    <rect class="g-celu" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="16"/>
    <rect class="g-pantalla" x="${p.x + m}" y="${p.y + m}" width="${p.w - 2 * m}" height="${p.h - 2 * m}" rx="9"/>
    <svg class="g-figura" x="${p.x + m + 4}" y="${p.y + m + 4}" width="${p.w - 2 * m - 8}" height="${p.h - 2 * m - 8}"></svg>
    ${extra}`;
}

/** Esquinas que marcan el cuadro dentro de la pantalla. */
function esquinas(orientacion) {
  const p = PANTALLA[orientacion] ?? PANTALLA.vertical;
  const a = p.x + 14, b = p.y + 14, c = p.x + p.w - 14, d = p.y + p.h - 14, l = 14;
  return `<path class="g-esquinas" d="M${a} ${b + l}V${b}h${l}M${c - l} ${b}h${l}v${l}M${c} ${d - l}v${l}h-${l}M${a + l} ${d}h-${l}v-${l}"/>`;
}

/** El dibujo de una escena, como texto SVG. */
export function dibujo(id, orientacion = "vertical") {
  const acostado = orientacion === "horizontal";
  switch (id) {
    case "celular":
      return `
        <g class="g-gira ${acostado ? "a-acostado" : "a-parado"}">
          <rect class="g-celu" x="125" y="40" width="70" height="124" rx="14"/>
          <rect class="g-pantalla" x="132" y="48" width="56" height="108" rx="8"/>
        </g>
        <g class="g-tilde"><circle cx="232" cy="52" r="18"/><path d="M223 52l6 6 12-13"/></g>`;
    case "altura":
      return `
        <path class="g-piso" d="M14 186h292"/>
        <g class="g-persona">
          <circle cx="80" cy="46" r="11"/>
          <path d="M80 57v62M80 119l-10 66M80 119l10 66M80 72l-14 34M80 72l14 34"/>
        </g>
        <rect class="g-mueble" x="224" y="142" width="60" height="44" rx="4"/>
        <g class="g-baja"><rect class="g-celu" x="244" y="98" width="22" height="42" rx="5"/></g>
        <path class="g-linea" d="M94 119H236"/>
        <text class="g-rotulo" x="164" y="110" text-anchor="middle">cadera</text>`;
    case "costado":
      return `
        <text class="g-rotulo g-chico" x="16" y="22">Visto desde arriba</text>
        <g class="g-persona-arriba">
          <ellipse cx="74" cy="100" rx="30" ry="12"/>
          <circle cx="74" cy="100" r="12"/>
          <path d="M74 82v-16M68 72l6-8 6 8"/>
        </g>
        <text class="g-rotulo" x="74" y="138" text-anchor="middle">vos</text>
        <g class="g-aleja">
          <path class="g-cono" d="M246 100L104 70v60z"/>
          <rect class="g-celu" x="244" y="84" width="10" height="32" rx="3"/>
        </g>
        <path class="g-linea" d="M80 172H244"/>
        <path class="g-punta" d="M238 166l8 6-8 6M86 166l-8 6 8 6"/>
        <text class="g-rotulo g-medida" x="162" y="162" text-anchor="middle">2 a 3 m</text>`;
    case "cuadro":
      return celularGrande(orientacion, esquinas(orientacion));
    case "grabar": {
      const p = PANTALLA[orientacion] ?? PANTALLA.vertical;
      return celularGrande(orientacion, `
        <g class="g-rec"><circle cx="${p.x + 22}" cy="${p.y + 22}" r="5"/><text x="${p.x + 31}" y="${p.y + 26}">REC</text></g>
        <g class="g-contador" transform="translate(${p.x + p.w - 22} ${p.y + 24})">
          <text class="n1" text-anchor="end">1</text><text class="n2" text-anchor="end">2</text><text class="n3" text-anchor="end">3</text>
        </g>`);
    }
    default:
      return "";
  }
}
