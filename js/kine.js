// El kine: la mascota de Movete Bien. Un kinesiólogo deportivo dibujado en SVG
// (cabeza pelada, barba, ambo azul, silbato y planilla) que se mueve con CSS:
// respira, parpadea, levanta el pulgar y festeja. Da un consejo por día según
// lo que toca hoy y lo que la persona marcó en su perfil.

const PIEL = "#EBAE82";
const PIEL_SOMBRA = "#D38E62";
const PELO = "#3A2A22";
const AMBO = "#1F3A5F";
const CELESTE = "#5BC8F5";

// estado: "" (quieto, solo respira y parpadea), "saluda" o "festeja".
export function dibujo({ estado = "", titulo = "El kine" } = {}) {
  return `<svg class="kine${estado ? ` kine-${estado}` : ""}" viewBox="0 0 200 220" role="img" aria-label="${titulo}">
  <g class="kine-todo">
    <path d="M26 220 C28 172 50 152 78 147 L122 147 C150 152 172 172 174 220 Z" fill="${AMBO}"/>
    <rect x="88" y="116" width="24" height="36" rx="6" fill="${PIEL_SOMBRA}"/>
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
      <ellipse cx="100" cy="72" rx="37" ry="45" fill="${PIEL}"/>
      <ellipse cx="86" cy="42" rx="13" ry="7" fill="#fff" opacity=".35"/>
      <path d="M64 82 C64 110 80 126 100 126 C120 126 136 110 136 82 C131 96 125 100 118 97 C112 94 107 92 100 92 C93 92 88 94 82 97 C75 100 69 96 64 82 Z" fill="${PELO}"/>
      <path class="kine-boca" d="M86 101 Q100 116 114 101 Q100 105 86 101 Z" fill="#7A2E2E"/>
      <path d="M89 102 Q100 106 111 102 L110 105 Q100 109 90 105 Z" fill="#fff"/>
      <ellipse cx="76" cy="84" rx="7" ry="4" fill="#E0735A" opacity=".25"/>
      <ellipse cx="124" cy="84" rx="7" ry="4" fill="#E0735A" opacity=".25"/>
      <path d="M77 59 Q86 52 95 58 M105 58 Q114 52 123 59" fill="none" stroke="${PELO}" stroke-width="5" stroke-linecap="round"/>
      <g class="kine-ojos">
        <ellipse cx="86" cy="70" rx="5" ry="6" fill="#22180F"/>
        <ellipse cx="114" cy="70" rx="5" ry="6" fill="#22180F"/>
        <circle cx="87.6" cy="68" r="1.6" fill="#fff"/>
        <circle cx="115.6" cy="68" r="1.6" fill="#fff"/>
      </g>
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
</svg>`;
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
export function consejo({ perfil, prefs, dia, hechos = 0, total = 0, hoy = new Date() } = {}) {
  if (total > 0 && hechos >= total) return { texto: "¡Hoy ya está! Estirá cinco minutos y a descansar.", estado: "festeja" };
  if (dia && !dia.hoy) return { texto: "Hoy descansás. Una caminata de 20 minutos ayuda a recuperar.", estado: "" };
  const opciones = [...GENERALES];
  for (const c of prefs?.cuidados ?? []) if (POR_CUIDADO[c]) opciones.push(POR_CUIDADO[c], POR_CUIDADO[c]);
  if (["60a74", "75a89", "90mas"].includes(perfil?.edad)) opciones.push("Tené una silla o una pared cerca para el equilibrio.", "Tené una silla o una pared cerca para el equilibrio.");
  if (perfil?.experiencia === "empiezo") opciones.push("Empezá con poco peso: primero la técnica, después la carga.");
  const n = Math.floor((hoy - new Date(hoy.getFullYear(), 0, 0)) / 864e5);
  return { texto: opciones[n % opciones.length], estado: hechos > 0 ? "saluda" : "" };
}
