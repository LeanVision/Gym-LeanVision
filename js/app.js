// Pantallas de la app y el recorrido: (la primera vez, unas preguntas) →
// inicio con las disciplinas → ejercicios → tutorial → video → análisis → resultado.
// Pensada para usarla con el celular en la mano, en el gimnasio: los botones
// importantes abajo, al alcance del pulgar, y el botón "atrás" del celular
// vuelve a la pantalla anterior (no cierra la app).

import { prepararCuadros } from "./geometria.js";
import { revisarToma } from "./calidad.js";
import { EJERCICIOS, GRUPOS, DISCIPLINAS } from "./ejercicios.js";
import { estimarPoses, detectorEnVivo, faltan } from "./pose.js";
import { suavizarPoses, prepararPoses } from "./suavizado.js";
import { resumirSerie, ritmo } from "./serie.js";
import { guardar as guardarSesion, sesiones as leerSesiones, comparar as compararSesion, borrar as borrarHistorial } from "./historial.js";
import { dibujar, dibujarPose } from "./dibujo.js";
import { crearSeguimiento, frase, elegirVoz } from "./envivo.js";
import { crearMedidor, profundidades, MEDIDOR } from "./profundidad.js";
import * as compartir from "./compartir.js";
import { animar } from "./animacion.js";
import { VERSION } from "./version.js";
import * as datos from "./datos.js";
import { PREGUNTAS, completo, sugerirDisciplina, NOMBRE_DIA, DIA_CORTO, migrar, esMenor, esMayor } from "./perfil.js";
import * as plan from "./plan.js";
import * as kine from "./kine.js";
import * as logrosYMejoras from "./progreso.js";
import * as personita from "./personita.js";
import * as grabate from "./grabate.js";
import * as terminos from "./terminos.js";
import * as descanso from "./descanso.js";
import * as instalar from "./instalar.js";
import * as buscador from "./buscador.js";
import { vecinos, listoParaSubir } from "./variantes.js";
import * as lectura from "./lectura.js";

const $ = (id) => document.getElementById(id);
const PANTALLAS = ["presentacion", "perfil", "permiso", "tuperfil", "personita", "inicio", "plan", "ejercicios", "historial", "variantes", "tutorial", "envivo", "analizando", "resultado"];
// Las pantallas de la barra de abajo (Hoy, Semana, Progreso y Perfil).
const PESTANAS_APP = ["inicio", "plan", "historial", "tuperfil"];
const COLOR_ESQUELETO = { fuera: "#C9CED6", bien: "#34C9A0", conErrores: "#FF9F1C" };
// El color de fondo sale de la hoja de estilos (cambia con el modo claro u oscuro).
const colorFondo = () => getComputedStyle(document.body).getPropertyValue("--fondo").trim() || "#F5F2EC";
let ejercicio = EJERCICIOS.sentadilla;
let idEjercicio = "sentadilla";
let pantalla = "inicio";
let leyendo = null; // el botón de escuchar que está hablando (1.44)
let pararAnimacion = () => {};
let ultimo = null; // el último video analizado, para analizarlo como otra variante

document.querySelectorAll("[data-version]").forEach((e) => { e.textContent = `v${VERSION}`; });

// ---------------------------------------------------------------------------
// Navegación. Cada pantalla es una entrada del historial del navegador: así
// el botón "atrás" de Android (y el gesto de iPhone) vuelve a la anterior.
// "analizando" se reemplaza por el resultado: no es un lugar al que volver.

function mostrar(id) {
  if (pantalla === "resultado" && id !== "resultado") cancelarVideo();
  pantalla = id;
  if (leyendo) dejarDeLeer();
  for (const p of PANTALLAS) $(p).hidden = p !== id;
  document.body.dataset.pantalla = id;
  $("volver").hidden = PESTANAS_APP.includes(id) || id === "presentacion"
    || (id === "perfil" && pasoPerfil === 0 && profundidad() === 0 && !primerRecorrido);
  $("cambiar-tema").hidden = ![...PESTANAS_APP, "ejercicios"].includes(id);
  $("cambiar-letra").hidden = $("cambiar-tema").hidden;
  $("pestanas-app").hidden = !PESTANAS_APP.includes(id);
  document.querySelectorAll("#pestanas-app [data-ir]").forEach((b) => {
    if (b.dataset.ir === id) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  // La barra del navegador toma el color de la pantalla.
  document.querySelector('meta[name="theme-color"]').content = id === "tutorial" ? colorEjercicio() : colorFondo();
  if (id !== "analizando") pararAnimacion();
  if (id !== "resultado") $("video").pause();
  if (id === "inicio") mostrarInicio();
  if (id === "historial") mostrarHistorial();
  if (id === "perfil") mostrarPerfil();
  if (id === "tuperfil") mostrarTuPerfil();
  if (id === "plan") mostrarPlan();
  if (id === "personita") mostrarPersonita();
  if (id === "presentacion") mostrarPresentacion();
  ajustarTitulos();
  window.scrollTo(0, 0);
  if (recorrido) pintarRecorrido();
}

const profundidad = () => history.state?.n ?? 0;
function ir(id, { reemplazar = false } = {}) {
  const estado = { pantalla: id, n: reemplazar ? profundidad() : profundidad() + 1, ejercicio: idEjercicio, disciplina };
  if (reemplazar) history.replaceState(estado, "");
  else history.pushState(estado, "");
  mostrar(id);
}
history.replaceState({ pantalla: "inicio", n: 0 }, "");

addEventListener("popstate", (ev) => {
  const estado = ev.state ?? { pantalla: "inicio", n: 0 };
  if (pantalla === "analizando") cancelarAnalisis();
  if (pantalla === "envivo") cancelarEnVivo();
  let destino = estado.pantalla;
  // Hacia adelante no se vuelve a "analizando" ni a la cámara: se muestra el tutorial.
  if (destino === "analizando" || destino === "envivo") destino = "tutorial";
  if (destino === "ejercicios" && DISCIPLINAS[estado.disciplina]) elegirDisciplina(estado.disciplina);
  if (destino === "perfil") empezarPerfil();
  // De una variante a otra (Más fácil o Más difícil) también se cambia la ficha.
  if (destino === "tutorial" && EJERCICIOS[estado.ejercicio]
    && (!["tutorial", "resultado", "analizando", "envivo"].includes(pantalla) || (pantalla === "tutorial" && estado.ejercicio !== idEjercicio))) {
    elegirEjercicio(estado.ejercicio);
  }
  mostrar(destino);
});

$("volver").addEventListener("click", () => {
  // En las preguntas, "atrás" vuelve a la pregunta anterior.
  if (pantalla === "perfil" && pasoPerfil > 0) {
    pasoPerfil -= 1;
    mostrar("perfil");
  } else if (primerRecorrido && pantalla === "perfil") pasoPrimeraVez("personita");
  else if (primerRecorrido && pantalla === "personita") {
    pasoPresentacion = kine.PRESENTACION.length - 1;
    pasoPrimeraVez("presentacion");
  } else history.back();
});
$("ir-inicio").addEventListener("click", () => history.go(-profundidad()));

// La barra de abajo: Hoy es la base; las otras pestañas se reemplazan entre
// sí, así el "atrás" del celular desde cualquiera vuelve a Hoy.
function irPestana(id) {
  if (id === pantalla) return window.scrollTo({ top: 0, behavior: "smooth" });
  if (id === "inicio") return history.go(-profundidad());
  ir(id, { reemplazar: PESTANAS_APP.includes(pantalla) && pantalla !== "inicio" });
}
$("pestanas-app").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-ir]");
  if (b) irPestana(b.dataset.ir);
});

// Modo claro u oscuro: automático (como el celular), claro u oscuro. El
// botón pasa de uno al otro y el elegido queda guardado (index.html lo aplica
// antes de pintar, para que no parpadee).
const TEMAS = ["auto", "claro", "oscuro"];
const NOMBRE_TEMA = { auto: "automático, como el celular", claro: "claro", oscuro: "oscuro" };
const temaElegido = () => document.documentElement.dataset.tema || "auto";
function mostrarBotonTema() {
  const tema = temaElegido();
  const siguiente = TEMAS[(TEMAS.indexOf(tema) + 1) % TEMAS.length];
  $("cambiar-tema").setAttribute("aria-label", `Tema: ${NOMBRE_TEMA[tema]}. Tocá para pasar a ${NOMBRE_TEMA[siguiente].split(",")[0]}`);
}
let ocultarAvisoTema = 0;
function avisoArriba(texto, ms = 1800) {
  const aviso = $("aviso-tema");
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(ocultarAvisoTema);
  ocultarAvisoTema = setTimeout(() => { aviso.hidden = true; }, ms);
}
$("cambiar-tema").addEventListener("click", () => {
  const tema = TEMAS[(TEMAS.indexOf(temaElegido()) + 1) % TEMAS.length];
  if (tema === "auto") delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = tema;
  try {
    if (tema === "auto") localStorage.removeItem("tema");
    else localStorage.setItem("tema", tema);
  } catch { /* sin almacenamiento */ }
  mostrarBotonTema();
  document.querySelector('meta[name="theme-color"]').content = colorFondo();
  avisoArriba(`Modo ${NOMBRE_TEMA[tema]}`);
});
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
  if (temaElegido() === "auto") document.querySelector('meta[name="theme-color"]').content = colorFondo();
});
mostrarBotonTema();

// ---------------------------------------------------------------------------
// Para leer mejor (1.44): letra, contraste y leer en voz alta. "Aa" en la
// barra pasa de un tamaño al otro; en Tu perfil están las tres cosas.

function pintarLectura() {
  const l = lectura.leer();
  lectura.aplicar(l);
  const siguiente = lectura.siguienteLetra(l.letra);
  $("cambiar-letra").setAttribute("aria-label", `${lectura.NOMBRE_LETRA[l.letra]}. Tocá para pasar a ${lectura.NOMBRE_LETRA[siguiente].toLowerCase()}`);
  document.querySelectorAll("#lectura-letra [data-letra]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.letra === l.letra)));
  $("lectura-contraste").checked = l.contraste;
  $("lectura-voz").checked = l.voz;
  $("lectura-voz").disabled = !window.speechSynthesis;
  if (!l.voz) dejarDeLeer();
}
function elegirLetra(letra) {
  lectura.guardar({ letra });
  pintarLectura();
  ajustarTitulos();
}
$("cambiar-letra").addEventListener("click", () => {
  const letra = lectura.siguienteLetra(lectura.leer().letra);
  elegirLetra(letra);
  avisoArriba(lectura.NOMBRE_LETRA[letra]);
});
document.querySelectorAll("#lectura-letra [data-letra]").forEach((b) => b.addEventListener("click", () => elegirLetra(b.dataset.letra)));
$("lectura-contraste").addEventListener("change", (ev) => { lectura.guardar({ contraste: ev.target.checked }); pintarLectura(); });
$("lectura-voz").addEventListener("change", (ev) => {
  lectura.guardar({ voz: ev.target.checked });
  pintarLectura();
  if (ev.target.checked) leerEnVoz("Listo. Tocá Escuchar y te leo lo que dice el kine.");
});

function dejarDeLeer() {
  if (leyendo) leyendo.setAttribute("aria-pressed", "false");
  leyendo = null;
  window.speechSynthesis?.cancel();
}
// Más pausado que los avisos en vivo, para que se entienda bien.
function leerEnVoz(texto, boton = null) {
  if (!window.speechSynthesis || !texto) return;
  dejarDeLeer();
  const d = new SpeechSynthesisUtterance(texto);
  d.lang = voz?.lang ?? "es-AR";
  if (voz) d.voice = voz;
  d.rate = 0.9;
  if (boton) {
    leyendo = boton;
    boton.setAttribute("aria-pressed", "true");
    const fin = () => { if (leyendo === boton) dejarDeLeer(); };
    d.onend = fin;
    d.onerror = fin;
  }
  speechSynthesis.speak(d);
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest?.(".escuchar");
  if (!b) return;
  if (leyendo === b) return dejarDeLeer();
  let texto;
  if (b.id === "escuchar-pasos") {
    texto = ejercicio.pasos.map((p, i) => `Paso ${i + 1}. ${lectura.textoParaDecir(p)}`).join(" ");
  } else if (b.id === "escuchar-recorrido") {
    texto = `${$("recorrido-titulo").textContent}. ${$("recorrido-texto").textContent}`;
  } else {
    const globo = b.closest(".kine-consejo-globo");
    const titulo = globo?.querySelector("strong")?.textContent ?? "";
    const cuerpo = globo?.querySelector(".kine-texto")?.innerHTML ?? "";
    texto = lectura.textoParaDecir(`${titulo === "El kine" ? "" : `${titulo}. `}${cuerpo}`);
  }
  leerEnVoz(texto, b);
});
pintarLectura();

// ---------------------------------------------------------------------------
// Inicio: la última serie (para repetirla con un toque) y los ejercicios.

const segundos = (s) => `${s.toFixed(1).replace(".", ",")} s`;
const reps = (n) => `${n} ${n === 1 ? "rep" : "reps"}`;
function cuando(fecha) {
  const d = new Date(fecha);
  const dias = Math.round((new Date(new Date().toDateString()) - new Date(d.toDateString())) / 864e5);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Ayer";
  return d.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}
const sesionesConocidas = () => leerSesiones().filter((s) => EJERCICIOS[s.ejercicio]);

// Términos y condiciones: se aceptan al pasar la presentación; quien no los
// aceptó (o aceptó una versión vieja) ve un aviso en el inicio.
function terminosAceptados() {
  try { return terminos.versionAceptada(localStorage.getItem("terminos")); } catch { return null; }
}
function aceptarTerminos() {
  try { localStorage.setItem("terminos", terminos.aceptacion()); } catch { /* sin almacenamiento */ }
  $("aviso-terminos").hidden = true;
}
$("aviso-terminos-ok").addEventListener("click", aceptarTerminos);

function mostrarInicio() {
  mostrarDisciplinas();
  $("aviso-terminos").hidden = !terminos.hayQueAvisar(terminosAceptados());
  pintarInstalar();
  if (!perfil) $("kine-bienvenida").innerHTML = kine.dibujo({ estado: "saluda", titulo: "El kine, tu guía en la app" });
  mostrarEncabezado();
  const semana = semanaActual();
  $("sin-perfil").hidden = !!perfil;
  $("explorar-inicio").hidden = !!semana;
  mostrarHoy(semana);
  mostrarTira(semana);
  const lista = sesionesConocidas();
  const s = lista[0];
  $("seguir").hidden = !s;
  if (!s) return;
  $("seguir").style.setProperty("--color", EJERCICIOS[s.ejercicio].color);
  $("seguir-nombre").textContent = EJERCICIOS[s.ejercicio].nombre;
  $("seguir-dato").textContent = `${cuando(s.fecha)} · ${reps(s.reps)} · ${s.errores?.length ? s.errores[0] : "sin errores"}`;
  $("seguir-puntaje").textContent = s.puntaje ?? "–";
  $("seguir-boton").dataset.ejercicio = s.ejercicio;
}
$("seguir-boton").addEventListener("click", (ev) => {
  elegirEjercicio(ev.currentTarget.dataset.ejercicio);
  ir("tutorial");
});

// Historial: todas las sesiones y el mejor puntaje de cada ejercicio.
function mostrarHistorial() {
  const lista = sesionesConocidas();
  const mejores = {};
  for (const s of lista) {
    if (s.puntaje != null && !(mejores[s.ejercicio] >= s.puntaje)) mejores[s.ejercicio] = s.puntaje;
  }
  $("mejores").innerHTML = Object.entries(mejores).map(([id, p]) => `
    <span class="mejor" style="--color: ${EJERCICIOS[id].color}"><span>${EJERCICIOS[id].nombre}</span><strong>${p}</strong></span>`).join("");
  $("mejores").hidden = !Object.keys(mejores).length;
  // Lo que va logrando con las semanas y cómo mejora la técnica.
  const l = logrosYMejoras.logros(lista);
  $("progreso-logros").innerHTML = `
    <div class="progreso-cabeza">
      <div class="kine-consejo-dibujo">${kine.dibujo({ estado: l.semanas ? "festeja" : "saluda", titulo: "El kine" })}</div>
      <p><strong>${l.semanas ? `${DOS(l.semanas)} entrenando` : "Tu progreso empieza acá"}</strong>
        ${!lista.length ? "Grabá tu primera serie y la próxima vez te muestro cuánto mejoraste."
          : l.proximo ? `Próximo hito: ${l.proximo.titulo}${l.faltan ? `, en ${DOS(l.faltan)}` : ""}.` : "Ya pasaste todos los hitos. ¡Seguí así!"}</p>
    </div>
    <ol class="logros">${l.lista.map((x) => `
      <li class="${x.logrado ? "logrado" : ""}"><span class="logro-marca" aria-label="${x.logrado ? "Logrado" : "Todavía no"}"></span>
        <span><strong>${x.titulo}</strong>${x.texto}</span></li>`).join("")}</ol>`;
  const m = logrosYMejoras.mejoras(lista).filter((x) => EJERCICIOS[x.ejercicio]).slice(0, 4);
  $("progreso-mejoras").innerHTML = m.length ? `
    <h2 class="subtitulo">Cómo mejora tu técnica</h2>
    <ul class="mejoras">${m.map((x) => `
      <li style="--color: ${EJERCICIOS[x.ejercicio].color}"><span>${EJERCICIOS[x.ejercicio].nombre}</span>
        <span class="mejora-numeros">${x.primera} → <strong>${x.ultima}</strong></span>
        <span class="mejora-cambio ${x.cambio > 0 ? "sube" : x.cambio < 0 ? "baja" : ""}">${x.cambio > 0 ? `+${x.cambio}` : x.cambio}</span></li>`).join("")}</ul>` : "";
  $("lista-sesiones").innerHTML = lista.length ? lista.map((s) => `
    <li><button class="sesion" data-ejercicio="${s.ejercicio}">
      <span class="sesion-color" style="background: ${EJERCICIOS[s.ejercicio].color}"></span>
      <span class="sesion-texto"><strong>${EJERCICIOS[s.ejercicio].nombre}</strong>
        <span class="sesion-fecha">${cuando(s.fecha)} · ${reps(s.reps)}${s.errores?.length ? ` · ${s.errores[0]}` : ""}</span></span>
      <span class="sesion-puntaje">${s.puntaje ?? "–"}</span>
    </button></li>`).join("") : `<li class="vacio">Todavía no hay sesiones guardadas.</li>`;
  $("borrar-historial").hidden = !lista.length;
}
$("lista-sesiones").addEventListener("click", (ev) => {
  const b = ev.target.closest(".sesion");
  if (!b) return;
  elegirEjercicio(b.dataset.ejercicio);
  ir("tutorial");
});
$("borrar-historial").addEventListener("click", () => {
  if (!confirm("¿Borrar todas las sesiones guardadas en este celular?")) return;
  borrarHistorial();
  mostrarHistorial();
});

// Los títulos no cortan palabras: si una no entra en el ancho, se achica el
// título hasta que entre (los grandes de cada pantalla y los de los recuadros).
const TITULO_MINIMO = 22; // px
const TITULO_RECUADRO_MINIMO = 12; // px
function ajustarTitulos() {
  document.querySelectorAll(".pantalla:not([hidden]) :is(.titulo-grande, .tarjeta-titulo)").forEach((h) => {
    h.style.fontSize = "";
    const minimo = h.classList.contains("tarjeta-titulo") ? TITULO_RECUADRO_MINIMO : TITULO_MINIMO;
    let tamano = parseFloat(getComputedStyle(h).fontSize);
    while (h.scrollWidth > h.clientWidth && tamano > minimo) {
      tamano -= 1;
      h.style.fontSize = `${tamano}px`;
    }
  });
  // En cada grilla, todos los recuadros con el tamaño del más chico.
  document.querySelectorAll(".pantalla:not([hidden]) .tarjetas").forEach((grilla) => {
    const titulos = [...grilla.querySelectorAll(".tarjeta-titulo")];
    if (!titulos.length) return;
    const menor = Math.min(...titulos.map((h) => parseFloat(getComputedStyle(h).fontSize)));
    titulos.forEach((h) => { h.style.fontSize = `${menor}px`; });
  });
}
addEventListener("resize", ajustarTitulos);
document.fonts?.ready.then(ajustarTitulos); // la letra ancha llega después y ocupa más

// Inicio: una pestaña por disciplina (Gym, Calistenia, Movilidad, Yoga) y sus
// ejercicios. Los que tienen variantes (remo, abdominales) van en un solo
// recuadro que lleva a elegir la variante. Se recuerda la última disciplina.
let disciplina = "gym";
try { disciplina = DISCIPLINAS[localStorage.getItem("disciplina")] ? localStorage.getItem("disciplina") : "gym"; } catch { /* sin almacenamiento */ }

// El color del ejercicio es el de la disciplina en la que se lo eligió
// (la sentadilla de Calistenia se ve amarilla; la de Gym, naranja).
const claveDe = (e) => e.grupo
  ?? Object.keys(EJERCICIOS).find((k) => EJERCICIOS[k] === e)
  ?? Object.keys(GRUPOS).find((k) => GRUPOS[k] === e);
const enDisciplina = (e) => DISCIPLINAS[disciplina].ejercicios.includes(claveDe(e));
const colorEjercicio = (e = ejercicio) => (enDisciplina(e) ? DISCIPLINAS[disciplina].color : e.color);

const tarjeta = (dato, valor, e, color) => `
  <button class="tarjeta" data-${dato}="${valor}" style="--color: ${color}">
    <span class="tarjeta-icono">
      <svg width="34" height="34" viewBox="${e.icono.caja}" fill="none" stroke="currentColor" stroke-width="5"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e.icono.trazos}</svg>
    </span>
    <span>
      <span class="tarjeta-titulo">${e.nombre}</span>
      <span class="tarjeta-texto">${e.resumen}</span>
    </span>
  </button>`;

const cantidad = (n) => `${n} ${n === 1 ? "ejercicio" : "ejercicios"}`;
const nombreDe = (clave) => (GRUPOS[clave] ?? EJERCICIOS[clave]).nombre;
// Inicio: una tarjeta grande por disciplina, con la sugerida marcada.
function mostrarDisciplinas() {
  const sugerencia = sugerirDisciplina(perfil);
  const sugerida = sugerencia?.id;
  const html = Object.entries(DISCIPLINAS).map(([id, d]) => {
    const e = GRUPOS[d.ejercicios[0]] ?? EJERCICIOS[d.ejercicios[0]];
    return `
    <button class="disciplina-tarjeta" data-disciplina="${id}" style="--color: ${d.color}">
      <span class="tarjeta-icono">
        <svg width="34" height="34" viewBox="${e.icono.caja}" fill="none" stroke="currentColor" stroke-width="5"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e.icono.trazos}</svg>
      </span>
      <span class="disciplina-texto">
        ${id === sugerida ? '<span class="sugerida">Sugerida para vos</span>' : ""}
        <span class="disciplina-nombre">${d.nombre}</span>
        <span class="disciplina-detalle">${id === sugerida ? sugerencia.motivo : d.descripcion} ${cantidad(d.ejercicios.length)}.</span>
      </span>
    </button>`;
  }).join("");
  $("lista-disciplinas").innerHTML = html;
  $("lista-disciplinas-plan").innerHTML = html;
}
for (const lista of ["lista-disciplinas", "lista-disciplinas-plan"]) {
  $(lista).addEventListener("click", (ev) => {
    const b = ev.target.closest(".disciplina-tarjeta");
    if (!b) return;
    elegirDisciplina(b.dataset.disciplina);
    ir("ejercicios");
  });
}

// La pantalla de ejercicios de una disciplina. Se recuerda la última elegida
// (la semana sugerida del inicio usa esa).
function elegirDisciplina(id) {
  disciplina = id;
  try { localStorage.setItem("disciplina", id); } catch { /* sin almacenamiento */ }
  const d = DISCIPLINAS[id];
  document.body.style.setProperty("--ejercicio", d.color);
  $("ejercicios-titulo").textContent = d.nombre;
  $("disciplina-descripcion").textContent = d.descripcion;
  $("tarjetas").innerHTML = d.ejercicios.map((clave) => GRUPOS[clave]
    ? tarjeta("grupo", clave, GRUPOS[clave], d.color)
    : tarjeta("ejercicio", clave, EJERCICIOS[clave], d.color)).join("");
  ajustarTitulos();
}
elegirDisciplina(disciplina);

// ---------------------------------------------------------------------------
// Buscador (1.40): por nombre o tocando una zona del cuerpo. Está en el inicio
// y en Semana; cada uno con su texto. Mientras se busca, las disciplinas se
// esconden para que los resultados queden a mano.

const tarjetaEncontrada = (id) => {
  const d = buscador.disciplinaDe(id);
  const color = d ? DISCIPLINAS[d].color : EJERCICIOS[id].color;
  return tarjeta("ejercicio", id, EJERCICIOS[id], color).replace('class="tarjeta"', `class="tarjeta" data-disciplina="${d ?? ""}"`);
};
const zonaElegida = {};
function pintarBusqueda(donde) {
  const texto = $(`buscar-${donde}`).value;
  const zona = zonaElegida[donde];
  document.querySelectorAll(`#zonas-${donde} [data-zona]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zona === zona)));
  const activo = !!buscador.normalizar(texto) || !!zona;
  const ids = zona ? buscador.deZona(zona) : buscador.buscar(texto);
  const lista = donde === "inicio" ? "lista-disciplinas" : "lista-disciplinas-plan";
  $(lista).hidden = activo;
  $(`resultados-${donde}`).hidden = !ids.length;
  $(`resultados-${donde}`).innerHTML = ids.map(tarjetaEncontrada).join("");
  $(`cuantos-${donde}`).hidden = !activo;
  $(`cuantos-${donde}`).textContent = ids.length
    ? cantidad(ids.length) + (zona ? ` para ${buscador.ZONAS[zona].nombre.toLowerCase()}` : "")
    : "No encontramos ese ejercicio. Probá con otra palabra, como «piernas» o «brazos».";
}
for (const donde of ["inicio", "plan"]) {
  $(`zonas-${donde}`).innerHTML = Object.entries(buscador.ZONAS)
    .map(([id, z]) => `<button class="chip-zona" data-zona="${id}" aria-pressed="false">${z.nombre}</button>`).join("");
  $(`zonas-${donde}`).addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-zona]");
    if (!b) return;
    zonaElegida[donde] = zonaElegida[donde] === b.dataset.zona ? null : b.dataset.zona;
    $(`buscar-${donde}`).value = ""; // una zona muestra todos los de esa zona
    pintarBusqueda(donde);
  });
  // Al escribir se busca en todo, sin la zona tocada antes.
  $(`buscar-${donde}`).addEventListener("input", () => { zonaElegida[donde] = null; pintarBusqueda(donde); });
  $(`buscar-${donde}`).addEventListener("keydown", (ev) => { if (ev.key === "Enter") ev.target.blur(); });
}

// ---------------------------------------------------------------------------
// Hoy y Semana: la semana combinada (js/plan.js) con lo que eligió en Tu perfil.

let guardadas = {};
try { guardadas = JSON.parse(localStorage.getItem("preferencias") ?? "{}") ?? {}; } catch { /* sin almacenamiento */ }
const prefs = () => plan.preferencias(perfil, guardadas);
function guardarPreferencias(cambio) {
  guardadas = { ...prefs(), ...cambio };
  try { localStorage.setItem("preferencias", JSON.stringify(guardadas)); } catch { /* sin almacenamiento */ }
}
// La variante y la fecha de la rutina se guardan sin fijar el resto de las
// preferencias, así la mezcla sigue saliendo de los gustos.
function guardarRutina(cambio) {
  guardadas = { ...guardadas, ...cambio };
  try { localStorage.setItem("preferencias", JSON.stringify(guardadas)); } catch { /* sin almacenamiento */ }
}
const semanaActual = () => (perfil ? plan.armarSemanaMixta(perfil, prefs()) : null);
const fechasSesiones = () => sesionesConocidas().map((s) => s.fecha);
const DOS = (n) => (n === 1 ? "1 semana" : `${n} semanas`);

// Para leer mejor (1.44): el botón de escuchar va en cada globo del kine; se
// ve solo si "Leer en voz alta" está prendido (CSS, con data-voz en <html>).
const ICONO_PARLANTE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg>`;
const BOTON_ESCUCHAR = `<button class="escuchar" aria-pressed="false">${ICONO_PARLANTE}<span>Escuchar</span></button>`;

// El kine con su globo. charla: si lo tocás, te da otro consejo.
const globoKine = ({ estado = "", titulo = "El kine", texto, acciones = "", charla = false, habla = true }) => `
  <div class="kine-consejo-dibujo"${charla ? ' data-charla="1"' : ""}>${kine.dibujo({ estado, habla })}</div>
  <div class="kine-consejo-globo"><strong>${titulo}</strong><span class="kine-texto">${texto}</span>${BOTON_ESCUCHAR}${acciones}</div>`;
function decirKine(id, globo) {
  $(id).hidden = !globo;
  if (globo) $(id).innerHTML = globoKine(globo);
}
const OBJETIVO_CORTO = { fuerza: "más fuerza", musculo: "ganar músculo", moverme: "moverte mejor", activo: "mantenerte activo", flexibilidad: "flexibilidad y calma" };
const iconoDe = (clave) => (GRUPOS[clave] ?? EJERCICIOS[clave]).icono;
const dibujoEjercicio = (clave) => {
  const i = iconoDe(clave);
  return `<svg viewBox="${i.caja}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${i.trazos}</svg>`;
};
const datosEjercicio = (x) => `data-${GRUPOS[x.clave] ? "grupo" : "ejercicio"}="${x.clave}" data-disciplina="${x.disciplina}"`;
const pastillas = (dia) => dia.disciplinas.map((d) => `<span class="pastilla" style="--color: ${DISCIPLINAS[d].color}">${DISCIPLINAS[d].nombre}</span>`).join("");

// La personita en un círculo de su color, con borde si tiene racha.
function pintarAvatar(el, { racha = 0 } = {}) {
  const p = personita.leer();
  el.style.setProperty("--avatar", p.color);
  el.classList.toggle("con-racha", racha > 0);
  el.innerHTML = personita.dibujo(p.pose);
}

function mostrarEncabezado() {
  const p = personita.leer();
  const fechas = fechasSesiones();
  const racha = plan.semanasSeguidas(fechas);
  pintarAvatar($("enc-avatar"), { racha });
  $("enc-hola").textContent = p.nombre ? `Hola, ${p.nombre}` : "Hola";
  const partes = [];
  if (racha) partes.push(`Racha de ${DOS(racha)}`);
  if (perfil) partes.push(`objetivo: ${OBJETIVO_CORTO[perfil.objetivo]}`);
  $("enc-dato").textContent = partes.length ? partes.join(" · ") : (p.nombre ? "Tu perfil" : "Armá tu personita");
  $("enc-semana").hidden = !perfil;
  if (perfil) {
    $("enc-semana").innerHTML = `<strong>${plan.diasEntrenados(fechas).size}/${perfil.dias}</strong><span>esta semana</span>`;
  }
}
$("encabezado").addEventListener("click", () => irPestana("tuperfil"));
$("empezar-perfil").addEventListener("click", () => {
  empezarPerfil();
  ir("perfil");
});

// Lo que toca hoy: los ejercicios en orden, con su cuánto y si ya se hizo hoy.
// Si hoy descansa, el próximo día.
function mostrarHoy(semana) {
  const dia = plan.diaDe(semana);
  $("hoy").hidden = !dia;
  $("kine-consejo").hidden = !dia;
  if (!dia) return;
  const sesiones = sesionesConocidas();
  // Si terminó y pidió más, se suman ejercicios de las mismas disciplinas.
  // Los que eligió quedan guardados por hoy, así no cambian cuando los hace.
  const extra = dia.hoy ? extrasHoy().map((c) => plan.itemExtra(perfil, c, dia)) : [];
  const items = [...dia.ejercicios, ...extra].map((x) => ({ ...x, hecho: dia.hoy && plan.hechoHoy(sesiones, x.clave) }));
  const siguiente = items.find((x) => !x.hecho);
  const empezado = items.some((x) => x.hecho);
  const rotulo = dia.hoy
    ? `Hoy · ${NOMBRE_DIA[dia.dia]} · unos ${dia.minutos} min`
    : `Hoy descansás · el ${NOMBRE_DIA[dia.dia].toLowerCase()} toca`;
  const boton = !siguiente
    ? "Hoy ya está: ver la semana"
    : `${empezado ? "Seguir" : dia.hoy ? "Empezar" : "Adelantar"}: ${plan.nombreDe(siguiente.clave)}`;
  $("hoy").innerHTML = `
    <p class="hoy-rotulo">${rotulo}</p>
    <h2 class="hoy-titulo">${dia.titulo}</h2>
    <div class="pastillas">${pastillas(dia)}</div>
    <ol class="hoy-lista">${items.map((x) => `
      <li><button class="hoy-ejercicio${x.hecho ? " hecho" : ""}" ${datosEjercicio(x)}>
        <span class="hoy-icono" style="--color: ${DISCIPLINAS[x.disciplina].color}">${dibujoEjercicio(x.clave)}</span>
        <span class="hoy-texto"><strong>${plan.nombreDe(x.clave)}</strong><span>${x.cuanto}${x.extra ? " · de más" : ""}</span></span>
        <span class="hoy-check" aria-label="${x.hecho ? "Hecho hoy" : "Sin hacer"}"></span>
      </button></li>`).join("")}</ol>
    <button class="boton hoy-seguir" ${siguiente ? datosEjercicio(siguiente) : 'data-ir-plan="1"'}
      style="--color: ${DISCIPLINAS[(siguiente ?? items[0]).disciplina].color}">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>${boton}
    </button>
    ${dia.hoy && !siguiente && masExtras(dia, sesiones).length
      ? `<button class="boton-texto hoy-mas" data-mas="1">¿Te quedaste con ganas? Sumá 2 ejercicios más</button>` : ""}`;
  const semanas = plan.semanasConRutina(prefs().desde);
  if (plan.proponerCambio(prefs())) {
    decirKine("kine-consejo", {
      estado: "piensa", titulo: "El kine te propone",
      texto: `Hace ${DOS(semanas)} que hacés los mismos ejercicios. Si querés, te doy otros para seguir progresando.`,
      acciones: `<span class="kine-acciones">
          <button class="boton principal chico" data-rutina="cambiar">Cambiar ejercicios</button>
          <button class="boton-texto" data-rutina="seguir">Seguir así</button>
        </span>`,
    });
  } else {
    const c = kine.consejo({ perfil, prefs: prefs(), dia, hechos: items.filter((x) => x.hecho).length, total: dia.hoy ? items.length : 0 });
    decirKine("kine-consejo", { ...c, titulo: "Consejo del kine · tocalo para otro", charla: true });
  }
  // Terminó todo lo de hoy: el kine festeja (una vez por día).
  if (dia.hoy && !siguiente) festejar(items.length);
}

// El festejo del día: una tarjeta con el kine saltando y papelitos.
function festejar(ejercicios) {
  try {
    if (localStorage.getItem("festejoHoy") === fechaHoy()) return;
    localStorage.setItem("festejoHoy", fechaHoy());
  } catch { return; }
  const semana = semanaActual();
  const hechos = plan.diasEntrenados(fechasSesiones());
  const semanaCompleta = !!semana && semana.dias.every((d) => hechos.has(d.dia));
  $("festejo-kine").innerHTML = kine.dibujo({ estado: "festeja", habla: true });
  $("festejo-texto").textContent = kine.festejoDelDia({ ejercicios, semanaCompleta });
  $("festejo").hidden = false;
  $("festejo-cerrar").focus();
}
$("festejo-cerrar").addEventListener("click", () => { $("festejo").hidden = true; });
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !$("festejo").hidden) $("festejo").hidden = true; });
$("festejo").addEventListener("click", (ev) => { if (ev.target === $("festejo")) $("festejo").hidden = true; });

// Tocar al kine: rebota, habla y, en el consejo del día, cuenta otro.
let toquesKine = 0;
document.addEventListener("click", (ev) => {
  const svg = ev.target.closest?.("svg.kine");
  if (!svg) return;
  svg.classList.remove("kine-entra", "kine-toca", "kine-habla");
  void svg.getBoundingClientRect(); // para que las animaciones arranquen de nuevo
  svg.classList.add("kine-toca", "kine-habla");
  const caja = svg.closest(".kine-consejo-dibujo");
  const texto = caja?.dataset.charla && caja.parentElement.querySelector(".kine-texto");
  if (texto) texto.textContent = kine.otroConsejo({ perfil, prefs: prefs(), n: ++toquesKine });
});

// Ejercicios de más pedidos hoy (se guardan con la fecha y vencen solos).
const fechaHoy = () => new Date().toDateString();
function extrasHoy() {
  try {
    const e = JSON.parse(localStorage.getItem("extraHoy") ?? "null");
    return e?.fecha === fechaHoy() && Array.isArray(e.claves) ? e.claves.filter((c) => EJERCICIOS[c] || GRUPOS[c]) : [];
  } catch { return []; }
}
// Dos más de las disciplinas del día, sin repetir lo que ya hizo hoy.
const masExtras = (dia, sesiones) => plan.extras(perfil, prefs(), dia, 2,
  [...extrasHoy(), ...Object.keys({ ...EJERCICIOS, ...GRUPOS }).filter((c) => plan.hechoHoy(sesiones, c))]);
$("kine-consejo").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-rutina]");
  if (!b) return;
  cambiarRutina(b.dataset.rutina === "cambiar");
});
// Cambiar los ejercicios (otra variante) o seguir igual: en los dos casos la
// propuesta vuelve dentro de unas semanas.
let rutinaCambiada = false;
function cambiarRutina(cambiar) {
  const p = prefs();
  rutinaCambiada = cambiar;
  guardarRutina({ desde: new Date().toISOString(), ...(cambiar ? { variante: p.variante + 1 } : {}) });
  mostrar(pantalla);
}
$("hoy").addEventListener("click", (ev) => {
  if (ev.target.closest("[data-mas]")) {
    const dia = plan.diaDe(semanaActual());
    const nuevos = dia ? masExtras(dia, sesionesConocidas()).map((x) => x.clave) : [];
    try { localStorage.setItem("extraHoy", JSON.stringify({ fecha: fechaHoy(), claves: [...extrasHoy(), ...nuevos] })); } catch { /* sin almacenamiento */ }
    mostrarInicio();
    return;
  }
  if (ev.target.closest("[data-ir-plan]")) irPestana("plan");
});

// La tira de la semana: cada día con los colores de sus disciplinas.
function columnas(dia) {
  if (!dia) return "";
  return dia.disciplinas.map((d) => {
    const n = dia.ejercicios.filter((x) => x.disciplina === d).length;
    return `<i style="flex: ${n}; background: ${DISCIPLINAS[d].color}"></i>`;
  }).join("");
}
function mostrarTira(semana) {
  $("tira-bloque").hidden = !semana;
  if (!semana) return;
  const hoy = new Date().getDay();
  const hechos = plan.diasEntrenados(fechasSesiones());
  const fuerza = semana.dias.filter((d) => d.disciplinas.some((x) => plan.FUERZA.includes(x))).length;
  const complementa = fuerza > 0 && semana.dias.some((d) => d.disciplinas.some((x) => plan.COMPLEMENTO.includes(x)));
  $("tira").innerHTML = `
    <span class="tira-dias">${[1, 2, 3, 4, 5, 6, 0].map((n) => {
      const dia = semana.dias.find((d) => d.dia === n);
      return `<span class="tira-dia${n === hoy ? " es-hoy" : ""}${hechos.has(n) ? " hecho" : ""}">
        <span class="tira-col">${columnas(dia)}</span>${DIA_CORTO[n]}</span>`;
    }).join("")}</span>
    <span class="tira-texto">${fuerza ? `Fuerza ${fuerza} ${fuerza === 1 ? "día" : "días"}` : `${semana.dias.length} ${semana.dias.length === 1 ? "día" : "días"}`}${complementa ? ", con movilidad o yoga para terminar" : ""}. Tocá para ver cada día.</span>`;
}
$("tira").addEventListener("click", () => irPestana("plan"));

// Semana: la mezcla, cada día de lunes a domingo y los avisos de los cuidados.
// El recordatorio va al calendario del celular como un archivo .ics.
try { $("recordatorio-hora").value = localStorage.getItem("recordatorioHora") || "19:00"; } catch { /* sin almacenamiento */ }
$("recordatorio-agregar").addEventListener("click", () => {
  const hora = $("recordatorio-hora").value || "19:00";
  const ics = plan.recordatorio(semanaActual(), { hora, url: location.origin + location.pathname });
  if (!ics) return;
  try { localStorage.setItem("recordatorioHora", hora); } catch { /* sin almacenamiento */ }
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  enlace.download = "movete-bien-recordatorio.ics";
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 5000);
  $("recordatorio-aviso").textContent = "Abrí el archivo y aceptá agregarlo al calendario. Si cambiás tus días, agregalo de nuevo y borrá el anterior.";
  $("recordatorio-aviso").hidden = false;
});

function mostrarPlan() {
  mostrarDisciplinas();
  const semana = semanaActual();
  $("plan-recordatorio").hidden = !semana;
  if (!semana) {
    decirKine("plan-kine", null);
    $("plan-resumen").textContent = "Contanos sobre vos y armamos tu semana combinando disciplinas.";
    $("plan-contenido").innerHTML = `<button class="boton principal ancho" id="plan-empezar">Contanos sobre vos</button>`;
    $("plan-empezar").addEventListener("click", () => { empezarPerfil(); ir("perfil"); });
    return;
  }
  const minutos = Math.round(semana.dias.reduce((t, d) => t + d.minutos, 0) / semana.dias.length / 5) * 5;
  $("plan-resumen").textContent = `${semana.dias.length} ${semana.dias.length === 1 ? "día" : "días"} · unos ${minutos} minutos cada uno`;
  const cuenta = plan.mezcla(semana);
  const hoy = new Date().getDay();
  const hechos = plan.diasEntrenados(fechasSesiones());
  decirKine("plan-kine", kine.sobreLaSemana({ dias: semana.dias.length, hechos: semana.dias.filter((d) => hechos.has(d.dia)).length }));
  const fila = (n) => {
    const dia = semana.dias.find((d) => d.dia === n);
    if (!dia) {
      return `<li class="dia-plan libre${n === hoy ? " es-hoy" : ""}"><span class="dia-nombre">${DIA_CORTO[n]}</span>
        <span class="dia-cuerpo dia-descanso">Descanso${n === hoy ? " · una caminata suave también suma" : ""}</span></li>`;
    }
    return `<li class="dia-plan${n === hoy ? " es-hoy" : ""}"><span class="dia-nombre">${DIA_CORTO[n]}</span>
      <span class="dia-cuerpo">
        <strong>${dia.titulo}</strong><span class="dia-minutos"> · unos ${dia.minutos} min</span>
        <span class="dia-ejercicios">${dia.ejercicios.map((x) => `<button class="chip-plan" ${datosEjercicio(x)} style="--color: ${DISCIPLINAS[x.disciplina].color}">${plan.nombreDe(x.clave)} <small>${x.cuanto}</small></button>`).join("")}</span>
      </span>
      ${hechos.has(n) ? '<span class="hoy-check" aria-label="Entrenaste este día"></span>' : ""}</li>`;
  };
  $("plan-contenido").innerHTML = `
    <div class="mezcla-tarjeta">
      <div class="mezcla-cabeza"><strong>Tu mezcla</strong><button class="boton-texto" id="plan-cambiar">Cambiar</button></div>
      <div class="mezcla-barra">${Object.entries(cuenta).map(([d, n]) => `<i style="flex: ${n}; background: ${DISCIPLINAS[d].color}"></i>`).join("")}</div>
      <div class="mezcla-leyenda">${Object.keys(cuenta).map((d) => `<span><i style="background: ${DISCIPLINAS[d].color}"></i>${DISCIPLINAS[d].nombre}</span>`).join("")}</div>
    </div>
    <h2 class="subtitulo">Día por día</h2>
    <ol class="dias-plan">${[1, 2, 3, 4, 5, 6, 0].map(fila).join("")}</ol>
    ${semana.avisos.map((a) => `<p class="nota">${a}</p>`).join("")}
    <p class="nota">Las series son un punto de partida: si una serie te queda fácil, sumá peso o repeticiones. Si sentís dolor, pará.</p>
    <div class="rutina-tarjeta">
      <p><strong>Tu rutina</strong>${(() => {
        const n = plan.semanasConRutina(prefs().desde);
        return n ? ` · hace ${DOS(n)} con estos ejercicios` : " · empezó esta semana";
      })()}</p>
      ${rutinaCambiada ? `<p class="nota rutina-lista" role="status">Listo: los ejercicios de cada día son otros. Lo que elegiste combinar se mantiene.</p>`
        : `<p class="nota">Cada unas ${plan.SEMANAS_PARA_CAMBIAR} semanas conviene cambiar los ejercicios para seguir progresando. Lo que elegiste combinar se mantiene.</p>`}
      <button class="boton secundario chico" id="plan-otra-rutina">Cambiar ejercicios</button>
    </div>`;
  $("plan-otra-rutina").addEventListener("click", () => cambiarRutina(true));
  rutinaCambiada = false;
  $("plan-cambiar").addEventListener("click", () => {
    irPestana("tuperfil");
    $("tuperfil-preferencias").scrollIntoView({ block: "start" });
  });
}

// ---------------------------------------------------------------------------
// La primera vez: el kine presenta la app, después la personita y los
// cuidados, y recién ahí las preguntas. Todo en el mismo lugar del historial
// (sin "atrás" del celular entre pasos), y el botón de volver va al paso anterior.

let primerRecorrido = false;
let pasoPresentacion = 0;
function pasoPrimeraVez(id) {
  history.replaceState({ pantalla: id, n: 0 }, "");
  mostrar(id);
}
function mostrarPresentacion() {
  const pasos = kine.PRESENTACION;
  const p = pasos[pasoPresentacion];
  $("presentacion-kine").innerHTML = kine.dibujo({ estado: p.estado, titulo: "El kine", habla: true });
  $("presentacion-paso").textContent = `${pasoPresentacion + 1} de ${pasos.length}`;
  $("presentacion-titulo").textContent = p.titulo;
  $("presentacion-texto").textContent = p.texto;
  $("presentacion-puntos").innerHTML = pasos.map((_, i) => `<span${i === pasoPresentacion ? ' class="actual"' : ""}></span>`).join("");
  const ultimo = pasoPresentacion === pasos.length - 1;
  $("presentacion-siguiente").textContent = ultimo ? "Empezar" : "Siguiente";
  $("presentacion-saltar").hidden = ultimo;
}
function terminarPresentacion() {
  try { localStorage.setItem("presentacionVista", "1"); } catch { /* sin almacenamiento */ }
  aceptarTerminos();
  pasoPrimeraVez("personita");
}
$("presentacion-siguiente").addEventListener("click", () => {
  if (pasoPresentacion < kine.PRESENTACION.length - 1) {
    pasoPresentacion += 1;
    mostrarPresentacion();
    ajustarTitulos();
  } else terminarPresentacion();
});
$("presentacion-saltar").addEventListener("click", terminarPresentacion);

// ---------------------------------------------------------------------------
// Perfil: una pregunta por pantalla. La primera vez aparece antes del inicio;
// después se cambia desde el inicio. "Ahora no" la saltea.

let perfil = null;
let perfilVisto = false;
try {
  perfil = JSON.parse(localStorage.getItem("perfil") ?? "null");
  const migrado = migrar(perfil);
  if (migrado !== perfil) localStorage.setItem("perfil", JSON.stringify(migrado));
  perfil = migrado;
  perfilVisto = localStorage.getItem("perfilVisto") === "1";
} catch { /* sin almacenamiento */ }
if (!completo(perfil)) perfil = null;
datos.marcarMenor(esMenor(perfil));
// Perfiles de antes de la 1.27: la rutina cuenta desde hoy.
if (perfil && !guardadas.desde) guardarRutina({ desde: new Date().toISOString() });
let pasoPerfil = 0;
let borrador = {};
let recorridoPendiente = false;

function empezarPerfil() {
  pasoPerfil = 0;
  borrador = { ...perfil };
}
function mostrarPerfil() {
  const q = PREGUNTAS[pasoPerfil];
  $("perfil-barra").style.width = `${((pasoPerfil + 1) / PREGUNTAS.length) * 100}%`;
  $("perfil-paso").textContent = `Pregunta ${pasoPerfil + 1} de ${PREGUNTAS.length}`;
  $("perfil-pregunta").textContent = q.titulo;
  $("perfil-intro").textContent = pasoPerfil === 0
    ? "Con estas respuestas te sugerimos por dónde empezar y armamos tu semana."
    : "";
  // El kine acompaña cada pregunta (en la primera, el saludo).
  $("perfil-intro").hidden = true;
  $("perfil-nota").textContent = borrador.edad === "menos18"
    ? "Tus respuestas se guardan en este celular. Con menos de 18, la app no comparte nada."
    : "Tus respuestas se guardan en este celular. Al final te preguntamos si querés compartirlas, sin tu nombre.";
  decirKine("perfil-kine", kine.EN_PREGUNTA[q.id]
    ? { estado: pasoPerfil === 0 ? "saluda" : q.id === "gustos" ? "guina" : "", texto: kine.EN_PREGUNTA[q.id] } : null);
  if (q.ayuda) {
    $("perfil-intro").textContent = q.ayuda;
    $("perfil-intro").hidden = false;
  }
  const elegidas = q.varias ? (Array.isArray(borrador[q.id]) ? borrador[q.id] : []) : null;
  $("perfil-opciones").setAttribute("role", q.varias ? "group" : "radiogroup");
  $("perfil-opciones").innerHTML = q.opciones.map((o, i) => `
    <button class="opcion${o.detalle ? " con-detalle" : ""}" role="${q.varias ? "checkbox" : "radio"}"
      aria-checked="${q.varias ? elegidas.includes(o.valor) : borrador[q.id] === o.valor}" data-indice="${i}">
      ${o.texto}${o.detalle ? `<span class="opcion-detalle">${o.detalle}</span>` : ""}</button>`).join("");
  $("perfil-seguir").hidden = !q.varias;
  $("perfil-seguir").disabled = q.varias && !elegidas.length;
  // La primera vez las preguntas son obligatorias: sin perfil no hay semana.
  $("perfil-omitir").hidden = !perfil;
  $("perfil-omitir").textContent = "Dejar como estaba";
  ajustarTitulos();
}
function salirDelPerfil() {
  perfilVisto = true;
  try { localStorage.setItem("perfilVisto", "1"); } catch { /* sin almacenamiento */ }
  // La primera vez, después de las preguntas, Hoy con el recorrido del kine.
  if (recorridoPendiente) {
    recorridoPendiente = false;
    history.replaceState({ pantalla: "inicio", n: 0 }, "");
    mostrar("inicio");
    empezarRecorrido();
    return;
  }
  if (profundidad() > 0) history.back();
  else {
    history.replaceState({ pantalla: "inicio", n: 0 }, "");
    mostrar("inicio");
  }
}
$("perfil-opciones").addEventListener("click", (ev) => {
  const b = ev.target.closest(".opcion");
  if (!b) return;
  const q = PREGUNTAS[pasoPerfil];
  const o = q.opciones[Number(b.dataset.indice)];
  if (q.varias) {
    // Varias respuestas: se prenden y apagan; "no sé" va sola.
    const antes = Array.isArray(borrador[q.id]) ? borrador[q.id] : [];
    const sinSolas = antes.filter((v) => !q.opciones.find((x) => x.valor === v)?.solo);
    borrador[q.id] = o.solo
      ? (antes.includes(o.valor) ? [] : [o.valor])
      : (sinSolas.includes(o.valor) ? sinSolas.filter((v) => v !== o.valor) : [...sinSolas, o.valor]);
    mostrarPerfil();
    return;
  }
  borrador[q.id] = o.valor;
  avanzarPerfil();
});
$("perfil-seguir").addEventListener("click", avanzarPerfil);
function avanzarPerfil() {
  if (pasoPerfil < PREGUNTAS.length - 1) {
    pasoPerfil += 1;
    mostrar("perfil");
    return;
  }
  const primeraVez = !perfil;
  const gustosAntes = JSON.stringify(perfil?.gustos ?? null);
  perfil = { ...borrador };
  primerRecorrido = false;
  try { localStorage.setItem("perfil", JSON.stringify(perfil)); } catch { /* sin almacenamiento */ }
  // Con gustos nuevos, la mezcla vuelve a salir de ellos; la rutina arranca de nuevo.
  if (primeraVez || JSON.stringify(perfil.gustos ?? null) !== gustosAntes) {
    const { combinar, ...resto } = guardadas;
    guardadas = { ...resto, desde: new Date().toISOString(), variante: 0 };
    guardarRutina({});
  }
  recorridoPendiente = primeraVez && !recorridoVisto();
  // Con 60 o más y sin haber elegido nada: letra grande y el botón de escuchar.
  const sugerida = lectura.sugerida({ mayor: esMayor(perfil), yaElegido: lectura.elegido() });
  if (sugerida) {
    lectura.guardar(sugerida);
    pintarLectura();
    avisoArriba("Agrandé la letra y sumé el botón Escuchar. Lo cambiás en Tu perfil", 6000);
  }
  datos.marcarMenor(esMenor(perfil));
  // La semana arranca con la disciplina sugerida.
  elegirDisciplina(sugerirDisciplina(perfil).id);
  // Con menos de 18 no se pide permiso para compartir: no se comparte nada.
  if (esMenor(perfil)) {
    salirDelPerfil();
    return;
  }
  // La primera vez, el permiso para compartir; después solo se manda (si hay permiso).
  if (datos.permiso() === null) {
    history.replaceState({ pantalla: "permiso", n: profundidad() }, "");
    mostrar("permiso");
    return;
  }
  datos.registrar("perfil", datos.datosPerfil(perfil, disciplina));
  salirDelPerfil();
}
$("perfil-omitir").addEventListener("click", salirDelPerfil);

// ---------------------------------------------------------------------------
// El recorrido: la primera vez, ya en Hoy, el kine señala cada parte y acompaña
// el primer ejercicio hasta el botón de grabar (los pasos, en js/kine.js).
// Un hueco oscurece todo menos lo señalado; en los pasos "tocar", lo señalado
// se puede tocar y el recorrido sigue en la pantalla siguiente.

let recorrido = null;
const recorridoVisto = () => { try { return localStorage.getItem("recorridoVisto") === "1"; } catch { return false; } };
const pasoActual = () => recorrido?.pasos[recorrido.i];
const visible = (el) => !!el && el.getClientRects().length > 0;
function objetivoActual() {
  const p = pasoActual();
  if (!p || p.pantalla !== pantalla) return null;
  const el = document.querySelector(p.objetivo);
  return visible(el) ? el : null;
}
function empezarRecorrido() {
  if (pantalla !== "inicio" || $("hoy").hidden) return;
  const s = perfil ? sugerirDisciplina(perfil) : null;
  const b = document.querySelector("#hoy .hoy-ejercicio[data-ejercicio]");
  recorrido = {
    i: 0,
    pasos: kine.recorrido({
      nombre: personita.leer().nombre?.trim() ?? "",
      recomendada: s ? DISCIPLINAS[s.id].nombre : "",
      motivo: s?.motivo ?? "",
      ejercicio: b ? plan.nombreDe(b.dataset.ejercicio) : "",
    }),
  };
  pintarRecorrido();
}
function terminarRecorrido() {
  recorrido = null;
  $("recorrido").hidden = true;
  try { localStorage.setItem("recorridoVisto", "1"); } catch { /* sin almacenamiento */ }
}
function pintarRecorrido() {
  const p = pasoActual();
  const el = objetivoActual();
  // Si lo señalado no está (otra pantalla, o hoy no hay ejercicios), termina.
  if (!el) return terminarRecorrido();
  const total = recorrido.pasos.length;
  const ultimo = recorrido.i === total - 1;
  $("recorrido-kine").innerHTML = kine.dibujo({ estado: p.estado, habla: true });
  $("recorrido-paso").textContent = `${recorrido.i + 1} de ${total}`;
  if (leyendo) dejarDeLeer();
  $("recorrido-titulo").textContent = p.titulo;
  $("recorrido-texto").textContent = p.texto;
  $("recorrido-siguiente").hidden = !!p.tocar;
  $("recorrido-siguiente").textContent = ultimo ? "Listo" : "Siguiente";
  $("recorrido-saltar").hidden = ultimo;
  $("recorrido-hueco").classList.toggle("tocar", !!p.tocar);
  $("recorrido").hidden = false;
  // Lo señalado al centro de la pantalla (la barra de abajo ya está a la vista).
  if (p.objetivo !== "#pestanas-app") el.scrollIntoView({ block: "center" });
  requestAnimationFrame(ubicarRecorrido);
  (p.tocar ? $("recorrido-saltar") : $("recorrido-siguiente")).focus({ preventScroll: true });
}
function ubicarRecorrido() {
  const el = objetivoActual();
  if (!el || $("recorrido").hidden) return;
  const r = el.getBoundingClientRect();
  const m = 6;
  Object.assign($("recorrido-hueco").style, {
    top: `${r.top - m}px`, left: `${r.left - m}px`, width: `${r.width + 2 * m}px`, height: `${r.height + 2 * m}px`,
  });
  // El globo va del lado donde hay más lugar, sin salirse de la pantalla.
  const g = $("recorrido-globo");
  const alto = g.offsetHeight;
  const abajo = r.top + r.height / 2 < innerHeight / 2;
  const top = abajo ? r.bottom + m + 12 : r.top - m - 12 - alto;
  g.style.top = `${Math.max(12, Math.min(innerHeight - alto - 12, top))}px`;
}
addEventListener("resize", ubicarRecorrido);
addEventListener("scroll", ubicarRecorrido, { passive: true });
$("recorrido-siguiente").addEventListener("click", () => {
  if (recorrido.i < recorrido.pasos.length - 1) {
    recorrido.i += 1;
    pintarRecorrido();
  } else terminarRecorrido();
});
$("recorrido-saltar").addEventListener("click", terminarRecorrido);
// Mientras dura, solo responde el globo; en un paso "tocar", también lo
// señalado, que se abre como siempre (y el recorrido sigue en la pantalla nueva).
document.addEventListener("click", (ev) => {
  if (!recorrido || $("recorrido").hidden || ev.target.closest("#recorrido-globo")) return;
  const el = objetivoActual();
  if (pasoActual()?.tocar && el?.contains(ev.target)) {
    recorrido.i += 1;
    $("recorrido").hidden = true;
    return;
  }
  ev.preventDefault();
  ev.stopPropagation();
}, true);
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && recorrido) terminarRecorrido(); });
$("tuperfil-guia").addEventListener("click", () => {
  irPestana("inicio");
  // Volver a Hoy pasa por el historial: el recorrido arranca cuando llega.
  if (pantalla === "inicio") empezarRecorrido();
  else addEventListener("popstate", () => setTimeout(empezarRecorrido), { once: true });
});

// ---------------------------------------------------------------------------
// Permiso para compartir datos sin el nombre (ver js/datos.js y privacidad.html).

$("permiso-si").addEventListener("click", () => {
  const email = $("permiso-email").value.trim();
  if (email && !datos.emailValido(email)) {
    $("permiso-error").hidden = false;
    $("permiso-email").focus();
    return;
  }
  datos.decidir(true);
  datos.registrar("perfil", datos.datosPerfil(perfil, disciplina));
  datos.registrarApertura();
  // Si vuelve a Tu perfil, el email aparece cuando termina de guardarse.
  if (email) datos.guardarEmail(email).then(() => { if (pantalla === "tuperfil") $("tuperfil-email").value = datos.emailGuardado() ?? ""; });
  salirDelPerfil();
});
$("permiso-no").addEventListener("click", () => {
  datos.decidir(false);
  salirDelPerfil();
});
$("permiso-email").addEventListener("input", () => { $("permiso-error").hidden = true; });

// ---------------------------------------------------------------------------
// Tu perfil: las respuestas, el progreso y qué se comparte.

const pregunta = (id) => PREGUNTAS.find((q) => q.id === id);
const RESPUESTA = (q) => (q.varias
  ? q.opciones.filter((o) => perfil?.[q.id]?.includes(o.valor)).map((o) => o.texto).join(", ") || null
  : q.opciones.find((o) => o.valor === perfil?.[q.id])?.texto);
function mostrarTuPerfil() {
  pintarInstalar();
  pintarLectura();
  const lista = sesionesConocidas();
  const p = personita.leer();
  const racha = plan.semanasSeguidas(lista.map((s) => s.fecha));
  pintarAvatar($("tuperfil-avatar"), { racha });
  $("tuperfil-nombre").textContent = p.nombre || "Tu perfil";
  $("tuperfil-resumen").textContent = perfil
    ? [OBJETIVO_CORTO[perfil.objetivo], RESPUESTA(pregunta("dias")), RESPUESTA(pregunta("lugar"))].map((t) => t.toLowerCase()).join(" · ").replace(/^./, (c) => c.toUpperCase())
    : "Contanos sobre vos para armar tu semana.";
  $("editar-personita").textContent = p.nombre ? "Editar tu personita" : "Armá tu personita";
  const puntajes = lista.map((s) => s.puntaje).filter((x) => x != null);
  const cifras = [
    [racha, racha === 1 ? "semana de racha" : "semanas de racha"],
    [lista.length, lista.length === 1 ? "sesión" : "sesiones"],
    [puntajes.length ? Math.max(...puntajes) : "–", "mejor puntaje"],
  ];
  $("tuperfil-progreso").innerHTML = cifras.map(([n, t]) => `
    <div class="cifra"><strong>${n}</strong><span>${t}</span></div>`).join("");
  mostrarPreferencias();
  $("tuperfil-respuestas").innerHTML = perfil
    ? PREGUNTAS.map((q) => `<div><dt>${q.corto ?? q.titulo}</dt><dd>${RESPUESTA(q) ?? "–"}</dd></div>`).join("")
    : `<div><dd>Todavía no respondiste las preguntas.</dd></div>`;
  $("tuperfil-editar-texto").textContent = perfil ? "Cambiar tus respuestas" : "Contanos sobre vos";
  const menor = esMenor(perfil);
  $("tuperfil-compartir").checked = !menor && datos.permiso() === "si";
  $("tuperfil-compartir").disabled = menor;
  $("tuperfil-email").disabled = menor;
  $("tuperfil-email-guardar").disabled = menor;
  $("tuperfil-menor").hidden = !menor;
  $("tuperfil-email").value = datos.emailGuardado() ?? "";
  $("tuperfil-email-aviso").hidden = true;
  $("tuperfil-borrar-aviso").hidden = true;
  confirmarBorrado = false;
  $("tuperfil-borrar").textContent = "Borrar lo que compartí";
}

// Qué combinar, cuidados y equipo: botones que se prenden y apagan. Se guardan
// en el celular y cambian la semana al instante. No se comparten.
const opcion = (grupo, valor, texto, prendida, color) => `
  <button class="opcion-chica" data-grupo-pref="${grupo}" data-valor="${valor}" aria-pressed="${prendida}"${color ? ` style="--color: ${color}"` : ""}>${texto}</button>`;
function mostrarPreferencias() {
  $("tuperfil-preferencias").hidden = !perfil;
  if (!perfil) return;
  const pr = prefs();
  $("pref-combinar").innerHTML = Object.entries(DISCIPLINAS)
    .map(([id, d]) => opcion("combinar", id, d.nombre, pr.combinar.includes(id), d.color)).join("");
  $("pref-cuidados").innerHTML = [
    ...plan.CUIDADOS.map((c) => opcion("cuidados", c.id, c.texto, pr.cuidados.includes(c.id))),
    opcion("cuidados", "", "Nada", !pr.cuidados.length),
  ].join("");
  const avisos = plan.CUIDADOS.filter((c) => pr.cuidados.includes(c.id)).map((c) => c.aviso);
  $("pref-cuidados-nota").textContent = avisos.length
    ? `${avisos.join(" ")} Si te duele, consultá a un profesional.`
    : "Si marcás una zona, la semana deja afuera los ejercicios que más la cargan.";
  $("pref-equipo").innerHTML = [
    ...plan.EQUIPO.map((e) => opcion("equipo", e.id, e.texto, pr.equipo.includes(e.id))),
    opcion("equipo", "", "Solo mi cuerpo", !pr.equipo.length),
  ].join("");
}
$("tuperfil-preferencias").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-grupo-pref]");
  if (!b) return;
  const grupo = b.dataset.grupoPref;
  const valor = b.dataset.valor;
  const actual = prefs()[grupo];
  let nuevo;
  if (!valor) nuevo = []; // "Nada" o "Solo mi cuerpo"
  else nuevo = actual.includes(valor) ? actual.filter((x) => x !== valor) : [...actual, valor];
  // Siempre al menos una disciplina para combinar.
  if (grupo === "combinar" && !nuevo.length) return;
  guardarPreferencias({ [grupo]: nuevo });
  mostrarPreferencias();
});
$("editar-personita").addEventListener("click", () => ir("personita"));

// ---------------------------------------------------------------------------
// Armá tu personita: apodo, pose y color, con la vista previa arriba.

let borradorPersonita = personita.leer();
function mostrarPersonita() {
  borradorPersonita = personita.leer();
  $("personita-nombre").value = borradorPersonita.nombre;
  // La primera vez: antes de las preguntas, con los cuidados y "Seguir".
  $("personita-paso").hidden = !primerRecorrido;
  $("personita-titulo").textContent = primerRecorrido ? "Armá tu personita" : "Tu personita";
  decirKine("personita-kine", primerRecorrido
    ? { estado: "saluda", texto: "Elegí cómo te vas a ver y contame si tenés que cuidar algo. Después te hago unas preguntas." } : null);
  $("personita-cuidados-bloque").hidden = !primerRecorrido;
  $("personita-racha").hidden = primerRecorrido;
  $("personita-listo").textContent = primerRecorrido ? "Seguir" : "Listo";
  pintarPersonita();
  pintarCuidadosPrimeraVez();
}
function pintarCuidadosPrimeraVez() {
  if (!primerRecorrido) return;
  const elegidos = prefs().cuidados;
  $("personita-cuidados").innerHTML = [
    ...plan.CUIDADOS.map((c) => opcion("cuidados", c.id, c.texto, elegidos.includes(c.id))),
    opcion("cuidados", "", "Nada", !elegidos.length),
  ].join("");
  const avisos = plan.CUIDADOS.filter((c) => elegidos.includes(c.id)).map((c) => c.aviso);
  $("personita-cuidados-nota").textContent = avisos.length
    ? `${avisos.join(" ")} Si te duele, consultá a un profesional.`
    : "Queda solo en tu celular. Lo podés cambiar cuando quieras en Perfil.";
}
// Solo los cuidados: el resto de las preferencias sale de las respuestas.
$("personita-cuidados").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-grupo-pref]");
  if (!b) return;
  const actual = prefs().cuidados;
  const v = b.dataset.valor;
  guardarRutina({ cuidados: !v ? [] : actual.includes(v) ? actual.filter((x) => x !== v) : [...actual, v] });
  pintarCuidadosPrimeraVez();
});
function pintarPersonita() {
  const b = borradorPersonita;
  const avatar = $("personita-avatar");
  avatar.style.setProperty("--avatar", b.color);
  avatar.innerHTML = personita.dibujo(b.pose);
  $("personita-poses").innerHTML = Object.entries(personita.POSES).map(([id, p]) => `
    <button class="pose" role="radio" aria-checked="${b.pose === id}" aria-label="${p.texto}" data-pose="${id}">${personita.dibujo(id)}</button>`).join("");
  $("personita-colores").innerHTML = personita.COLORES.map((c) => `
    <button class="color" role="radio" aria-checked="${b.color === c.valor}" aria-label="${c.texto}" data-color="${c.valor}" style="--avatar: ${c.valor}"></button>`).join("");
}
$("personita-poses").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-pose]");
  if (!b) return;
  borradorPersonita.pose = b.dataset.pose;
  pintarPersonita();
});
$("personita-colores").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-color]");
  if (!b) return;
  borradorPersonita.color = b.dataset.color;
  pintarPersonita();
});
$("personita-nombre").addEventListener("input", (ev) => { borradorPersonita.nombre = ev.target.value; });
$("personita-listo").addEventListener("click", () => {
  personita.guardar(borradorPersonita);
  if (primerRecorrido) {
    empezarPerfil();
    pasoPrimeraVez("perfil");
  } else history.back();
});

$("tuperfil-editar").addEventListener("click", () => {
  empezarPerfil();
  ir("perfil");
});
$("tuperfil-compartir").addEventListener("change", (ev) => {
  datos.decidir(ev.currentTarget.checked);
  if (ev.currentTarget.checked && perfil) datos.registrar("perfil", datos.datosPerfil(perfil, disciplina));
});
function avisoEmail(texto) {
  $("tuperfil-email-aviso").textContent = texto;
  $("tuperfil-email-aviso").hidden = false;
}
$("tuperfil-email-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const email = $("tuperfil-email").value.trim();
  if (!datos.emailValido(email)) return avisoEmail("Revisá el email, parece que le falta algo.");
  avisoEmail("Guardando…");
  avisoEmail(await datos.guardarEmail(email) ? "Listo, te vamos a escribir a ese email." : "No se pudo guardar. Probá de nuevo con conexión.");
});
// Borrar pide un segundo toque, para no hacerlo sin querer.
let confirmarBorrado = false;
$("tuperfil-borrar").addEventListener("click", async () => {
  if (!confirmarBorrado) {
    confirmarBorrado = true;
    $("tuperfil-borrar").textContent = "Tocá de nuevo para borrar todo";
    return;
  }
  confirmarBorrado = false;
  $("tuperfil-borrar").textContent = "Borrar lo que compartí";
  const ok = await datos.borrarCompartido();
  $("tuperfil-borrar-aviso").textContent = ok
    ? "Listo, borramos lo que compartiste y dejamos de compartir."
    : "No se pudo borrar. Probá de nuevo con conexión.";
  $("tuperfil-borrar-aviso").hidden = false;
  $("tuperfil-compartir").checked = datos.permiso() === "si";
  $("tuperfil-email").value = datos.emailGuardado() ?? "";
});

function elegirGrupo(idGrupo) {
  const g = GRUPOS[idGrupo];
  const color = colorEjercicio(g);
  document.body.style.setProperty("--ejercicio", color);
  $("variantes-titulo").textContent = g.nombre;
  $("variantes-intro").textContent = g.intro;
  $("variantes-nota").textContent = g.noSeRevisan;
  $("tarjetas-variantes").innerHTML = Object.entries(EJERCICIOS)
    .filter(([, e]) => e.grupo === idGrupo).map(([id, e]) => tarjeta("ejercicio", id, e, color)).join("");
}

document.addEventListener("click", (ev) => {
  const b = ev.target.closest(".tarjeta, .hoy-ejercicio, .chip-plan, .hoy-seguir, .chip-escalera");
  if (!b || !(b.dataset.grupo || b.dataset.ejercicio)) return;
  // Desde Hoy o Semana: el ejercicio toma el color de la disciplina de ese día.
  if (b.dataset.disciplina && DISCIPLINAS[b.dataset.disciplina]) elegirDisciplina(b.dataset.disciplina);
  if (b.dataset.grupo) {
    elegirGrupo(b.dataset.grupo);
    ir("variantes");
  } else {
    elegirEjercicio(b.dataset.ejercicio);
    ir("tutorial");
  }
});

// ---------------------------------------------------------------------------
// Tutorial: arriba un solo botón con el videito de cómo grabarte, la técnica
// en pestañas y los botones de grabar abajo, siempre a la vista.

const PESTANAS = ["pasos", "errores"];
function elegirPestana(nombre) {
  for (const p of PESTANAS) {
    $(`tab-${p}`).setAttribute("aria-selected", String(p === nombre));
    $(`panel-${p}`).hidden = p !== nombre;
  }
}
PESTANAS.forEach((p) => $(`tab-${p}`).addEventListener("click", () => elegirPestana(p)));
$("preparacion").addEventListener("click", () => abrirGrabate());

// ---------------------------------------------------------------------------
// Cómo grabarte: el videito en escenas. Pasa solo de una a otra (salvo con
// "reducir movimiento"); tocando a los costados se va para atrás o adelante.

const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const grab = { escenas: [], i: 0, reloj: 0, pararMuneco: () => {} };

function pintarEscena() {
  const e = grab.escenas[grab.i];
  const svg = $("grabate-dibujo");
  grab.pararMuneco();
  svg.innerHTML = grabate.dibujo(e.id, ejercicio.orientacion);
  svg.dataset.escena = e.id;
  void svg.getBoundingClientRect(); // para que las animaciones arranquen de nuevo
  const figura = svg.querySelector(".g-figura");
  grab.pararMuneco = figura ? animar(figura, idEjercicio) : () => {};
  $("grabate-kine").innerHTML = kine.dibujo({ estado: e.estado, habla: true });
  $("grabate-titulo").textContent = e.titulo;
  $("grabate-texto").textContent = e.texto;
  $("grabate-barras").querySelectorAll("button").forEach((b, n) => {
    b.className = n < grab.i ? "vista" : n === grab.i ? "actual" : "";
    b.setAttribute("aria-selected", String(n === grab.i));
  });
  $("grabate-barras").style.setProperty("--duracion", `${grabate.DURACION}ms`);
  $("grabate-barras").classList.toggle("quieto", quieto());
  clearTimeout(grab.reloj);
  if (!quieto() && grab.i < grab.escenas.length - 1) grab.reloj = setTimeout(() => irEscena(grab.i + 1), grabate.DURACION);
}
function irEscena(n) {
  grab.i = Math.max(0, Math.min(grab.escenas.length - 1, n));
  pintarEscena();
}
function abrirGrabate() {
  grab.escenas = grabate.escenas({ orientacion: ejercicio.orientacion });
  $("grabate-ejercicio").textContent = `Cómo grabarte · ${ejercicio.nombre}`;
  $("grabate-barras").innerHTML = grab.escenas
    .map((e, n) => `<button role="tab" aria-label="${n + 1}: ${e.titulo}"><span></span></button>`).join("");
  $("grabate-barras").querySelectorAll("button").forEach((b, n) => b.addEventListener("click", () => irEscena(n)));
  $("grabate").hidden = false;
  document.body.classList.add("con-grabate");
  irEscena(0);
  $("grabate-cerrar").focus({ preventScroll: true });
}
function cerrarGrabate() {
  if ($("grabate").hidden) return;
  clearTimeout(grab.reloj);
  grab.pararMuneco();
  grab.pararMuneco = () => {};
  $("grabate").hidden = true;
  document.body.classList.remove("con-grabate");
}
$("grabate-cerrar").addEventListener("click", cerrarGrabate);
$("grabate-anterior").addEventListener("click", () => irEscena(grab.i - 1));
$("grabate-siguiente").addEventListener("click", () => irEscena(grab.i + 1));
$("grabate-repetir").addEventListener("click", () => irEscena(0));
// Grabar desde el videito lo cierra y abre la cámara en vivo.
$("grabate-grabar").addEventListener("click", () => { cerrarGrabate(); grabarSerie(); });
$("grabate").addEventListener("click", (ev) => { if (ev.target === $("grabate")) cerrarGrabate(); });
document.addEventListener("keydown", (ev) => {
  if ($("grabate").hidden) return;
  if (ev.key === "Escape") cerrarGrabate();
  else if (ev.key === "ArrowRight") irEscena(grab.i + 1);
  else if (ev.key === "ArrowLeft") irEscena(grab.i - 1);
});
window.addEventListener("popstate", cerrarGrabate);

const CELULAR = {
  vertical: { texto: "Celular parado", dibujo: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>' },
  horizontal: { texto: "Celular acostado", dibujo: '<rect x="2.5" y="7" width="19" height="10" rx="2.5"/><path d="M18.5 11v2"/>' },
};

// Más fácil y más difícil (1.40): botones a los escalones de al lado. Si el
// otro ejercicio está en la disciplina actual se queda en ella; si no, toma
// la suya (pararse de la silla es de movilidad).
function chipEscalera(id, sentido, { listo = false } = {}) {
  const d = DISCIPLINAS[disciplina].ejercicios.includes(id) ? disciplina : buscador.disciplinaDe(id) ?? "";
  return `<button class="chip-escalera${listo ? " listo" : ""}" data-ejercicio="${id}" data-disciplina="${d}">
    <span class="escalera-sentido">${sentido}</span><span class="escalera-nombre">${EJERCICIOS[id].nombre}</span></button>`;
}
function pintarEscalera(el, { facil = [], dificil = [], nota = "", listo = false }) {
  const chips = [...facil.map((id) => chipEscalera(id, "Más fácil")), ...dificil.map((id) => chipEscalera(id, "Más difícil", { listo }))];
  el.hidden = !chips.length;
  el.innerHTML = chips.length ? (nota ? `<p class="escalera-nota">${nota}</p>` : "") + `<div class="escalera-chips">${chips.join("")}</div>` : "";
}

function elegirEjercicio(id) {
  idEjercicio = id;
  ejercicio = EJERCICIOS[id];
  document.body.style.setProperty("--ejercicio", colorEjercicio());
  $("tutorial-titulo").textContent = ejercicio.nombre;
  $("tutorial-resumen").textContent = ejercicio.resumen;
  const celular = CELULAR[ejercicio.orientacion] ?? CELULAR.vertical;
  $("prep-celular").innerHTML = celular.dibujo;
  $("prep-resumen").textContent = `${celular.texto} · de costado · a 2 o 3 m`;
  $("escuchar-pasos").innerHTML = `${ICONO_PARLANTE}<span>Escuchar los pasos</span>`;
  $("pasos").innerHTML = ejercicio.pasos.map((p, i) => `
    <li class="${i === ejercicio.pasoClave ? "clave" : ""}"><span class="paso-numero">${i + 1}</span><span>${p}</span></li>`).join("");
  // Los errores que revisamos salen de la misma lista que usa el análisis.
  $("lista-errores").innerHTML = Object.values(ejercicio.problemas)
    .map((p) => `<li><strong>${p.titulo}</strong>${p.consejo}</li>`).join("");
  $("no-revisamos").innerHTML = `<strong>No revisamos:</strong> ${ejercicio.noRevisamos}`;
  // En el videito, debajo: lo propio de este ejercicio (si tiene algo).
  $("consejos-filmacion").innerHTML = ejercicio.consejosFilmacion.map((c) => `<li>${c}</li>`).join("");
  const listo = listoParaSubir(leerSesiones(), id);
  pintarEscalera($("tutorial-escalera"), { ...vecinos(id), listo,
    nota: listo && vecinos(id).dificil.length ? "Tus dos últimas series dieron 85 o más: ya podés probar la más difícil." : "" });
  decirKine("tutorial-kine", { estado: "saluda", titulo: "Para grabarte", texto: kine.paraFilmar({ ejercicio: id }) });
  elegirPestana("pasos");
}
elegirEjercicio("sentadilla");

// Modo de análisis: rápido (por defecto) o preciso. Se recuerda en el celular.
const NOTAS_MODO = {
  rapido: "Tarda poco y alcanza para la mayoría de los videos.",
  preciso: "Modelo más grande y el doble de cuadros: más exacto en movimientos rápidos, pero tarda unas 4 veces más.",
};
let modo = "rapido";
try { modo = localStorage.getItem("modoAnalisis") === "preciso" ? "preciso" : "rapido"; } catch { /* sin almacenamiento */ }
function elegirModo(m) {
  modo = m;
  document.querySelectorAll("[data-modo]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.modo === m)));
  $("modo-nota").textContent = NOTAS_MODO[m];
  try { localStorage.setItem("modoAnalisis", m); } catch { /* sin almacenamiento */ }
}
document.querySelectorAll("[data-modo]").forEach((b) => b.addEventListener("click", () => elegirModo(b.dataset.modo)));
elegirModo(modo);

// Solo para probar la pantalla en vivo sin cámara: con ?prueba-en-vivo en la
// dirección, el video elegido hace de cámara (se ve y se analiza en vivo).
const pruebaEnVivo = new URLSearchParams(location.search).has("prueba-en-vivo");
for (const id of ["grabar", "elegir", "elegir-otro"]) {
  $(id).addEventListener("change", (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // permite elegir el mismo archivo otra vez
    if (!archivo) return;
    if (pruebaEnVivo && id === "elegir") empezarEnVivo({ archivo });
    else analizar(archivo);
  });
}

// ---------------------------------------------------------------------------
// En vivo (1.33): Grabar serie abre la cámara dentro de la app. Mientras hacés
// la serie cuenta las repeticiones y dice qué corregir (en pantalla y en voz
// alta); al terminar, muestra el mismo análisis que con un video. Las
// imágenes se analizan en el celular y no salen de ahí.

const hayCamaraEnVivo = () => !!navigator.mediaDevices?.getUserMedia && window.isSecureContext;
let enVivo = null; // la serie en vivo que está corriendo
let voz = null;
let vozActiva = true;
let camaraDeAtras = false; // por defecto la de adelante: así ves el contador
try {
  vozActiva = localStorage.getItem("vozEnVivo") !== "0";
  camaraDeAtras = localStorage.getItem("camaraEnVivo") === "atras";
} catch { /* sin almacenamiento */ }

if (window.speechSynthesis) {
  const cargarVoz = () => { voz = elegirVoz(speechSynthesis.getVoices()); };
  cargarVoz();
  speechSynthesis.addEventListener?.("voiceschanged", cargarVoz);
}
function decir(texto) {
  if (!vozActiva || !texto || !window.speechSynthesis) return;
  const d = new SpeechSynthesisUtterance(texto);
  d.lang = voz?.lang ?? "es-AR";
  if (voz) d.voice = voz;
  d.rate = 1.05;
  speechSynthesis.cancel(); // lo nuevo primero: no se acumulan avisos viejos
  speechSynthesis.speak(d);
}
// En iPhone la voz solo arranca si el primer aviso sale de un toque.
function despertarVoz() {
  if (!window.speechSynthesis) return;
  const d = new SpeechSynthesisUtterance(" ");
  d.volume = 0;
  speechSynthesis.speak(d);
}
function pintarVoz() {
  $("envivo-voz").setAttribute("aria-pressed", String(vozActiva));
  $("envivo-voz").setAttribute("aria-label", vozActiva ? "Voz activada. Tocá para silenciar" : "Voz silenciada. Tocá para activar");
}
$("envivo-voz").addEventListener("click", () => {
  vozActiva = !vozActiva;
  try { localStorage.setItem("vozEnVivo", vozActiva ? "1" : "0"); } catch { /* sin almacenamiento */ }
  if (!vozActiva) window.speechSynthesis?.cancel();
  else despertarVoz();
  pintarVoz();
});

function grabarSerie() {
  // Sin cámara en vivo (navegador viejo o sin https): la cámara del celular.
  if (!hayCamaraEnVivo()) return $("grabar").click();
  despertarVoz();
  empezarEnVivo();
}
$("boton-grabar").addEventListener("click", grabarSerie);

function avisoEnVivo(texto, { hablar = true } = {}) {
  $("envivo-aviso").textContent = texto;
  if (hablar) decir(texto);
}
function contarEnVivo(numero) {
  $("envivo-numero").textContent = numero;
  $("envivo-unidad").textContent = ejercicio.isometrico ? (numero === 1 ? "segundo" : "segundos")
    : numero === 1 ? "repetición" : "repeticiones";
}
function errorEnVivo(texto) {
  $("envivo-camara").hidden = true;
  $("envivo-barra").hidden = true;
  $("envivo-error").hidden = false;
  $("envivo-error-texto").textContent = texto;
  decirKine("envivo-error-kine", { estado: "piensa", texto: "Igual te lo analizo: grabá con la cámara del celular y al terminar te digo qué corregir." });
}
$("envivo-error-volver").addEventListener("click", () => history.back());

// Corta la cámara, el grabador y la voz. Devuelve la serie que corría.
function pararEnVivo() {
  const vivo = enVivo;
  if (!vivo) return null;
  enVivo = null;
  vivo.activo = false;
  vivo.stream?.getTracks().forEach((t) => t.stop());
  const video = $("envivo-video");
  video.pause();
  video.srcObject = null;
  window.speechSynthesis?.cancel();
  soltarPantalla();
  return vivo;
}
function cancelarEnVivo() {
  const vivo = pararEnVivo();
  if (vivo?.grabador && vivo.grabador.state !== "inactive") vivo.grabador.stop();
}
$("envivo-cerrar").addEventListener("click", () => history.back());

$("envivo-girar").addEventListener("click", () => {
  if (enVivo?.archivo) return;
  camaraDeAtras = !camaraDeAtras;
  try { localStorage.setItem("camaraEnVivo", camaraDeAtras ? "atras" : "adelante"); } catch { /* sin almacenamiento */ }
  // Se arranca de nuevo con la otra cámara (la serie empieza de cero).
  cancelarEnVivo();
  empezarEnVivo({ reemplazar: true });
});

// El formato que el celular sabe grabar (iPhone: mp4; Android: webm).
function formatoGrabacion() {
  if (!window.MediaRecorder) return null;
  return ["video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
    .find((f) => MediaRecorder.isTypeSupported?.(f)) ?? "";
}

async function empezarEnVivo({ archivo = null, reemplazar = false } = {}) {
  cancelarAnalisis();
  cancelarEnVivo();
  const vivo = { activo: true, archivo, stream: null, grabador: null, partes: [], formato: null };
  enVivo = vivo;
  ir("envivo", { reemplazar: reemplazar || pantalla === "envivo" });
  $("envivo-camara").hidden = false;
  $("envivo-barra").hidden = false;
  $("envivo-error").hidden = true;
  $("envivo-terminar").disabled = true;
  $("envivo-ejercicio").textContent = ejercicio.nombre;
  $("envivo-girar").hidden = !!archivo;
  $("envivo-camara").classList.toggle("espejo", !archivo && !camaraDeAtras);
  $("envivo-camara").classList.remove("con-errores", "bien");
  pintarVoz();
  contarEnVivo(0);
  vivo.medidor = crearMedidor(idEjercicio);
  $("envivo-profundidad").hidden = !vivo.medidor;
  pintarProfundidad(null);
  avisoEnVivo(archivo ? "Preparando el video…" : "Abriendo la cámara…", { hablar: false });
  dibujarPose($("envivo-esqueleto"), 1, 1, null);
  mantenerPantalla();

  const video = $("envivo-video");
  try {
    if (archivo) {
      video.srcObject = null;
      video.src = URL.createObjectURL(archivo);
    } else {
      vivo.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: camaraDeAtras ? "environment" : "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (!vivo.activo) return vivo.stream.getTracks().forEach((t) => t.stop());
      video.removeAttribute("src");
      video.srcObject = vivo.stream;
    }
    video.muted = true;
    video.playsInline = true;
    await video.play();
    if (!vivo.activo) return;
    avisoEnVivo("Preparando el análisis… La primera vez tarda un poco más.", { hablar: false });
    const detectar = await detectorEnVivo(video);
    if (!vivo.activo) return;

    // Se graba la serie para poder verla después con el análisis encima.
    vivo.formato = vivo.stream ? formatoGrabacion() : null;
    if (vivo.formato != null) {
      try {
        vivo.grabador = new MediaRecorder(vivo.stream, vivo.formato ? { mimeType: vivo.formato } : undefined);
        vivo.grabador.ondataavailable = (e) => { if (e.data?.size) vivo.partes.push(e.data); };
        vivo.grabador.start(1000);
      } catch { vivo.grabador = null; /* sin grabación: el análisis sale igual */ }
    }
    if (archivo) { video.currentTime = 0; await video.play(); }
    vivo.inicio = performance.now();
    vivo.seguimiento = crearSeguimiento({
      analizar: (poses) => ejercicio.analizar(prepararCuadros(suavizarPoses(poses, { aspecto: video.videoWidth / video.videoHeight }), video.videoWidth, video.videoHeight, { forzar: window.forzarVista }).cuadros),
      problemas: ejercicio.problemas,
      isometrico: ejercicio.isometrico,
    });
    $("envivo-terminar").disabled = false;
    avisoEnVivo(archivo || !vivo.medidor ? "Ponete entero en el cuadro, de costado. Te aviso cuando te vea."
      : camaraDeAtras ? "Ponete entero en el cuadro, de costado. Cuando llegues abajo te digo «¡Ahí!»."
        : "Ponete entero en el cuadro, de costado, mirando la pantalla: la barra te muestra cuánto bajás.", { hablar: false });
    seguirEnVivo(vivo, video, detectar);
  } catch (error) {
    if (!vivo.activo) return;
    console.error(error);
    pararEnVivo();
    errorEnVivo(error.name === "NotAllowedError" || error.name === "SecurityError"
      ? "No tenemos permiso para usar la cámara. Podés darlo en la configuración del navegador."
      : /fetch|network/i.test(error.message)
        ? (navigator.onLine === false
          ? "Estás sin señal. La primera vez el análisis necesita internet para bajarse; después funciona sin señal."
          : "No pudimos descargar el análisis. Revisá la conexión a internet.")
        : "No pudimos abrir la cámara en vivo en este celular.");
  }
}

// Cuadro a cuadro: busca la pose, dibuja el esqueleto y pasa los avisos.
const CUADROS_EN_VIVO = 20; // por segundo, como mucho
// 1.46, celulares lentos: si buscar la pose tarda, se espera más entre un
// cuadro y otro para que la pantalla y la voz no se traben (el análisis usa
// como mucho 2 de cada 3 partes del tiempo). Si tarda tanto que una
// repetición rápida se puede escapar, se avisa una vez.
const VIVO_LENTO = { holgura: 1.5, avisarDesde: 0.25 /* s por cuadro */, cuadrosParaAvisar: 20 };
function seguirEnVivo(vivo, video, detectar) {
  let anterior = -Infinity;
  let demora = 0; // s que tarda buscar la pose (promedio que se va moviendo)
  let avisoLento = false;
  const pedir = () => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(cuadro) : requestAnimationFrame(cuadro));
  const cuadro = () => {
    if (!vivo.activo) return;
    if (vivo.archivo && video.ended) return terminarEnVivo();
    // Ni con la placa de video ni con el procesador: este celular no puede en vivo.
    if (detectar.roto) {
      cancelarEnVivo();
      return errorEnVivo("Este celular no puede analizar mientras grabás.");
    }
    const t = vivo.archivo ? video.currentTime : (performance.now() - vivo.inicio) / 1000;
    try { cuadroEnVivo(t); } catch (e) {
      // Un cuadro que falla no corta la serie.
      console.error(e);
      if (pruebaEnVivo) $("envivo-aviso").textContent = `Error: ${e.message}`;
    }
    pedir();
  };
  let vistos = 0, revisados = 0;
  const cuadroEnVivo = (t) => {
    if (t - anterior >= Math.max(1 / CUADROS_EN_VIVO, demora * VIVO_LENTO.holgura) - 0.005) {
      anterior = t;
      revisados++;
      let pose;
      const reloj = performance.now();
      try { pose = detectar(); } catch (e) {
        console.error(e);
        if (pruebaEnVivo) vivo.error = e.message;
        pose = { landmarks: null, mundo: null };
      }
      const tardo = (performance.now() - reloj) / 1000;
      demora = revisados === 1 ? tardo : demora * 0.8 + tardo * 0.2;
      if (!avisoLento && revisados >= VIVO_LENTO.cuadrosParaAvisar && demora > VIVO_LENTO.avisarDesde) {
        avisoLento = true;
        avisoEnVivo("Este celular analiza despacio: hacé las repeticiones lentas para que no se me escape ninguna.");
      }
      if (pose.landmarks) vistos++;
      const eventos = vivo.seguimiento.agregar({ t, ...pose });
      let color = "#FFFFFF";
      for (const e of eventos) {
        if (e.tipo === "rep") {
          contarEnVivo(e.numero);
          vivo.ultimaBien = !e.problema;
        }
        if (e.tipo === "postura") vivo.ultimaBien = !e.problema;
        avisoEnVivo(frase(e));
      }
      if (ejercicio.isometrico && vivo.seguimiento.analisis?.repeticiones?.length) {
        contarEnVivo(Math.floor(vivo.seguimiento.analisis.segundos ?? 0));
      }
      if (vivo.ultimaBien != null) color = vivo.ultimaBien ? COLOR_ESQUELETO.bien : COLOR_ESQUELETO.conErrores;
      $("envivo-camara").classList.toggle("bien", vivo.ultimaBien === true);
      $("envivo-camara").classList.toggle("con-errores", vivo.ultimaBien === false);
      const medida = vivo.medidor ? profundidadEnVivo(vivo, video) : null;
      const abajo = (medida?.porcentaje ?? 0) >= 100;
      dibujarPose($("envivo-esqueleto"), video.videoWidth, video.videoHeight, pose.landmarks, color, abajo);
      if (vivo.medidor) {
        pintarProfundidad(medida);
        avisarAbajo(vivo, medida);
      }
      // Solo en la prueba sin cámara: cuántos cuadros vio, para revisar.
      if (pruebaEnVivo && !vivo.seguimiento.teVio && revisados % 10 === 0) {
        $("envivo-aviso").textContent = `Prueba: ${vistos} de ${revisados} cuadros con pose · ${detectar.estado ?? ""}${detectar.error ? ` · ${detectar.error}` : ""}${vivo.error ? ` · ${vivo.error}` : ""} · ${video.videoWidth}×${video.videoHeight}`;
      }
    }
  };
  pedir();
}

// Profundidad en vivo (1.34): con los últimos cuadros (para elegir el lado
// y suavizar), cuánto bajó en este momento.
const VENTANA_PROFUNDIDAD = 15; // cuadros
function profundidadEnVivo(vivo, video) {
  const ventana = vivo.seguimiento.poses.slice(-VENTANA_PROFUNDIDAD);
  if (!ventana.at(-1)?.landmarks) return null;
  const { cuadros } = prepararCuadros(suavizarPoses(ventana, { aspecto: video.videoWidth / video.videoHeight }), video.videoWidth, video.videoHeight, { forzar: window.forzarVista });
  return vivo.medidor.medir(cuadros.at(-1)?.a);
}
// Con la cámara de atrás no te ves en la pantalla: la barra no te sirve, así
// que al llegar a la profundidad pedida te lo dice la voz, una vez por
// repetición. Con la de adelante lo ves (el esqueleto se pone verde).
function avisarAbajo(vivo, medida) {
  if (!medida) return;
  if (medida.porcentaje < MEDIDOR.termina) vivo.dijoAbajo = false;
  if (medida.porcentaje >= 100 && !vivo.dijoAbajo) {
    vivo.dijoAbajo = true;
    if (camaraDeAtras && !vivo.archivo) decir("¡Ahí!");
  }
}
function pintarProfundidad(medida) {
  const caja = $("envivo-profundidad");
  caja.classList.toggle("sin-ver", !medida);
  if (!medida) return;
  $("envivo-relleno").style.height = `${medida.porcentaje}%`;
  $("envivo-mejor").classList.toggle("visible", medida.mejor > 0);
  $("envivo-mejor").style.bottom = `calc(${medida.mejor}% - 2px)`;
  $("envivo-porcentaje").textContent = `${medida.porcentaje} %`;
  caja.classList.toggle("llego", medida.llego);
}

// Una grabación de MediaRecorder (webm) a veces no trae la duración: se la
// busca saltando al final, así se puede mover por el video del resultado.
function arreglarDuracion(video) {
  video.addEventListener("loadedmetadata", () => {
    if (video.duration !== Infinity) return;
    video.addEventListener("timeupdate", () => { video.currentTime = 0; }, { once: true });
    video.currentTime = 1e101;
  }, { once: true });
}

$("envivo-terminar").addEventListener("click", () => terminarEnVivo());
async function terminarEnVivo() {
  const vivo = enVivo;
  if (!vivo?.seguimiento) return;
  const ancho = $("envivo-video").videoWidth, alto = $("envivo-video").videoHeight;
  // Que termine de entregar lo grabado antes de cortar.
  const grabado = vivo.grabador && vivo.grabador.state !== "inactive"
    ? new Promise((r) => { vivo.grabador.onstop = r; vivo.grabador.stop(); })
    : Promise.resolve();
  pararEnVivo();
  await grabado;
  const poses = vivo.seguimiento.poses;
  if (!poses.some((p) => p.landmarks)) {
    return errorEnVivo("No te vimos en la cámara. Probá alejarte un poco para entrar entero, de costado.");
  }
  const video = $("video");
  if (video.src) URL.revokeObjectURL(video.src);
  if (vivo.archivo) video.src = URL.createObjectURL(vivo.archivo);
  else if (vivo.partes.length) {
    video.src = URL.createObjectURL(new Blob(vivo.partes, { type: vivo.grabador?.mimeType || vivo.formato || "video/webm" }));
    arreglarDuracion(video);
  } else video.removeAttribute("src");
  const { poses: suaves, cambios } = prepararPoses(poses, { aspecto: ancho / alto });
  const { cuadros, lado, vista } = prepararCuadros(suaves, ancho, alto, { forzar: window.forzarVista });
  ultimo = { poses: suaves, lado, cuadros, vista, toma: revisarToma(cuadros, vista, undefined, cambios), limpieza: cambios, idSesion: null, enVivo: true };
  analizarUltimo();
}

// ---------------------------------------------------------------------------
// Analizando: etapas, porcentaje, pantalla encendida y cancelar.

let enCurso = null; // { id, control } del análisis que está corriendo
let numeroAnalisis = 0;
let bloqueoPantalla = null;

// Que el celular no apague la pantalla mientras analiza (si el navegador deja).
async function mantenerPantalla() {
  try { bloqueoPantalla = await navigator.wakeLock?.request("screen"); } catch { /* no se pudo, sigue igual */ }
}
function soltarPantalla() {
  bloqueoPantalla?.release().catch(() => {});
  bloqueoPantalla = null;
}
// El bloqueo se pierde si la app pasa a segundo plano: al volver, se pide otra vez.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && enCurso) mantenerPantalla();
});

// Mientras analiza, el kine piensa y va diciendo qué mira.
function kineAnalizando() {
  let i = 0;
  decirKine("analizando-kine", { estado: "piensa", texto: kine.MIENTRAS_ANALIZA[0] });
  const reloj = setInterval(() => {
    i = Math.min(i + 1, kine.MIENTRAS_ANALIZA.length - 1);
    const t = $("analizando-kine").querySelector(".kine-texto");
    if (t) t.textContent = kine.MIENTRAS_ANALIZA[i];
  }, 3500);
  return () => clearInterval(reloj);
}

function etapa(nombre) {
  const orden = ["modelo", "cuadros", "reps"];
  const actual = orden.indexOf(nombre);
  $("etapas").querySelectorAll("li").forEach((li) => {
    const i = orden.indexOf(li.dataset.etapa);
    li.className = i < actual ? "hecha" : i === actual ? "actual" : "";
  });
}

function progreso(f) {
  const p = Math.round(f * 100);
  $("progreso").style.width = `${p}%`;
  $("porcentaje").textContent = `${p} %`;
}

function cancelarAnalisis() {
  if (!enCurso) return;
  enCurso.control.abort();
  enCurso = null;
  soltarPantalla();
  pararAnimacion();
  $("video").pause();
}
$("cancelar").addEventListener("click", () => {
  cancelarAnalisis();
  history.back();
});

// Lo que se le dice a la persona cuando algo falla (el detalle técnico queda aparte).
function explicarError(error) {
  if (error.sinPersona) return "No encontramos a una persona en el video.";
  if (/leer el video|reproducir/i.test(error.message)) return "No pudimos abrir el video. Puede estar en un formato que este navegador no lee: probá grabarlo de nuevo con la cámara del celular.";
  if (/fetch|network/i.test(error.message)) {
    return navigator.onLine === false
      ? "Estás sin señal. La primera vez el análisis necesita internet para bajarse (unos 9 MB); después funciona sin señal."
      : "No pudimos descargar el modelo de análisis. Revisá la conexión a internet y probá otra vez.";
  }
  // Sin aceleración gráfica (WebGL) el modelo no arranca, ni siquiera con el
  // procesador (1.45: pasó en un navegador sin placa de video).
  if (!tieneWebGL()) {
    return "Este navegador tiene apagada la aceleración gráfica, y el análisis la necesita. Probá con Chrome o Safari actualizados, o activala en la configuración del navegador.";
  }
  return "Algo falló al procesar el video en este celular.";
}

function tieneWebGL() {
  try {
    const lienzo = document.createElement("canvas");
    return Boolean(lienzo.getContext("webgl2") || lienzo.getContext("webgl"));
  } catch {
    return false;
  }
}

async function analizar(archivo) {
  cancelarAnalisis();
  const id = ++numeroAnalisis;
  const control = new AbortController();
  enCurso = { id, control };
  ir("analizando", { reemplazar: pantalla === "analizando" });
  $("analizando-trabajando").hidden = false;
  $("analizando-error").hidden = true;
  $("analizando-ejercicio").textContent = ejercicio.nombre;
  pararAnimacion();
  const pararMuneco = animar($("animacion"), idEjercicio);
  const pararKine = kineAnalizando();
  pararAnimacion = () => { pararMuneco(); pararKine(); };
  progreso(0);
  etapa("modelo");
  $("estado").textContent = modo === "preciso" ? "La primera vez se descarga el modelo preciso (unos 30 MB)." : "";
  mantenerPantalla();

  const video = $("video");
  if (video.src) URL.revokeObjectURL(video.src);
  video.src = URL.createObjectURL(archivo);
  // Mientras se analiza, el video no puede estar en una pantalla oculta: en
  // iPhone un video con display:none no carga cuadros y el análisis se
  // queda en 0 %. Se lo pasa a un lugar visible pero transparente.
  document.body.append(video);
  video.classList.add("analizandose");
  try {
    let desde = null; // cuándo empezó a recorrer los cuadros
    const crudas = await estimarPoses(video, (f) => {
      if (enCurso?.id !== id) return;
      etapa("cuadros");
      desde ??= performance.now();
      $("estado").textContent = faltan((performance.now() - desde) / 1000, f);
      progreso(f);
    }, modo, control.signal);
    if (enCurso?.id !== id) return;
    etapa("reps");
    // Puntos limpios (cruces, saltos, huesos raros), huecos cortos rellenados y
    // temblor suavizado; el informe dice si la toma es confiable (ver suavizado.js).
    const { poses, cambios } = prepararPoses(crudas, { aspecto: video.videoWidth / video.videoHeight });
    if (!poses.some((p) => p.landmarks)) {
      throw Object.assign(new Error("no encontramos a nadie en el video"), { sinPersona: true });
    }
    // window.forzarVista ("2d" o "3d") es solo para las pruebas.
    const { cuadros, lado, vista } = prepararCuadros(poses, video.videoWidth, video.videoHeight, { forzar: window.forzarVista });
    ultimo = { poses, lado, cuadros, vista, toma: revisarToma(cuadros, vista, undefined, cambios), limpieza: cambios, idSesion: null };
    enCurso = null;
    analizarUltimo();
  } catch (error) {
    if (error.name === "AbortError" || enCurso?.id !== id) return; // lo canceló la persona
    console.error(error);
    enCurso = null;
    pararAnimacion();
    $("analizando-trabajando").hidden = true;
    $("analizando-error").hidden = false;
    $("error-texto").textContent = explicarError(error);
    $("error-tecnico").textContent = error.message;
    window.scrollTo(0, 0);
  } finally {
    if (numeroAnalisis === id) {
      soltarPantalla();
      video.classList.remove("analizandose");
      document.querySelector(".reproductor").prepend(video);
    }
  }
}

$("ver-como-filmar").addEventListener("click", () => {
  window.addEventListener("popstate", () => setTimeout(abrirGrabate, 0), { once: true });
  history.back(); // al tutorial, y ahí el videito
});

// ---------------------------------------------------------------------------
// Resultado.

/** Analiza el último video con el ejercicio elegido (sin volver a buscar las poses). */
function analizarUltimo() {
  const { poses, lado, cuadros, toma, vista } = ultimo;
  const analisis = ejercicio.analizar(cuadros);
  // Variantes: si el video parece de otra, se avisa y se ofrece analizarlo como esa.
  const parecida = ejercicio.grupo ? GRUPOS[ejercicio.grupo].detectar(cuadros) : null;
  const otraVariante = parecida && parecida !== idEjercicio ? parecida : null;
  // Historial: una sesión por video (si se reanaliza como otra variante, se reemplaza).
  const anterior = compararSesion(idEjercicio, ultimo.idSesion);
  const videoNuevo = !ultimo.idSesion;
  ultimo.idSesion = guardarSesion({
    ejercicio: idEjercicio,
    nombre: ejercicio.nombre,
    puntaje: analisis.puntaje,
    reps: analisis.repeticiones.length,
    errores: analisis.principales.slice(0, 2).map(({ tipo }) => ejercicio.problemas[tipo].titulo),
  }, ultimo.idSesion);
  // Con permiso, el resumen del análisis (una vez por video; nunca el video).
  if (videoNuevo) datos.registrar("analisis", datos.datosAnalisis({ ejercicio: idEjercicio, disciplina, analisis, vista, toma }));
  mostrarResultado({ poses, lado, toma, analisis, otraVariante, anterior });
  window.ultimoAnalisis = { ejercicio: ejercicio.nombre, toma, analisis, lado, otraVariante, vista, limpieza: ultimo.limpieza, cuadros: poses.length, cuadros3d: poses.filter((p) => p.mundo).length }; // para las pruebas y para depurar
}

$("analizar-como").addEventListener("click", (ev) => {
  elegirEjercicio(ev.currentTarget.dataset.ejercicio);
  analizarUltimo();
});
$("otra-serie").addEventListener("click", () => history.back()); // al tutorial del mismo ejercicio

function mostrarResultado({ poses, lado, toma, analisis, otraVariante, anterior }) {
  const { repeticiones, principales, puntaje } = analisis;
  const PROBLEMAS = ejercicio.problemas;
  const video = $("video");
  video.currentTime = 0;

  $("resultado-ejercicio").textContent = ejercicio.nombre;
  $("puntaje").textContent = puntaje ?? "–";
  const conErrores = repeticiones.filter((r) => r.problemas.length).length;
  $("chip-reps").textContent = ejercicio.isometrico ? `${analisis.segundos} s` : reps(repeticiones.length);
  $("titulo-reps").textContent = ejercicio.isometrico ? ejercicio.tuPostura : "Repetición por repetición";
  // Lo que salió, en palabras: sin inventar categorías que el análisis no tiene.
  $("veredicto").textContent = !repeticiones.length ? (ejercicio.isometrico ? "Sin medición" : "Sin repeticiones")
    : !conErrores ? "Sin errores"
    : ejercicio.isometrico ? "Para corregir"
    : `${conErrores} de ${repeticiones.length} para corregir`;
  $("veredicto").classList.toggle("con-errores", conErrores > 0);
  $("resumen-texto").textContent = !repeticiones.length
    ? (ejercicio.isometrico ? ejercicio.sinRepeticiones : `No encontramos repeticiones. ${ejercicio.sinRepeticiones}`)
    : conErrores ? "" : "¡Muy bien! No encontramos errores.";

  // Contra las sesiones anteriores del mismo ejercicio (guardadas en el celular).
  $("comparacion").hidden = !anterior || puntaje == null;
  if (anterior && puntaje != null) {
    const diferencia = puntaje - anterior.anterior.puntaje;
    $("comparacion").textContent = puntaje > anterior.mejor ? "¡Récord!"
      : diferencia === 0 ? "Igual que la anterior"
      : `${diferencia > 0 ? "+" : ""}${diferencia} vs. la anterior`;
    $("resumen-texto").textContent = [$("resumen-texto").textContent,
      `La vez anterior: ${anterior.anterior.puntaje}. Tu mejor: ${anterior.mejor}.`].filter(Boolean).join(" ");
  }

  $("avisos").hidden = toma.ok && !analisis.avisos.length;
  $("avisos").innerHTML = [...toma.avisos, ...analisis.avisos].map((a) => `<p>${a}</p>`).join("")
    + (toma.ok ? "" : "<p><strong>Los resultados pueden no ser exactos.</strong></p>");

  $("otra-variante").hidden = !otraVariante;
  if (otraVariante) {
    $("otra-variante-texto").textContent = `Parece que hiciste ${EJERCICIOS[otraVariante].nombre.toLowerCase()}, no ${ejercicio.nombre.toLowerCase()}.`;
    $("analizar-como").textContent = `Analizar como ${EJERCICIOS[otraVariante].nombre.toLowerCase()}`;
    $("analizar-como").dataset.ejercicio = otraVariante;
  }

  prepararDescanso();

  // El kine reacciona al resultado.
  decirKine("resultado-kine", kine.sobreElResultado({
    puntaje, repeticiones: repeticiones.length, conErrores,
    record: !!anterior && puntaje != null && puntaje > anterior.mejor,
    problema: principales[0] ? PROBLEMAS[principales[0].tipo].titulo : "",
  }));

  // Si ya le sale muy bien, la forma más difícil; si le cuesta mucho, la más fácil.
  const { facil, dificil } = vecinos(idEjercicio);
  if (dificil.length && listoParaSubir(leerSesiones(), idEjercicio)) {
    pintarEscalera($("resultado-escalera"), { dificil, listo: true, nota: "Dos series seguidas con 85 o más. Cuando quieras, probá un paso más:" });
  } else if (facil.length && puntaje != null && puntaje < 50) {
    pintarEscalera($("resultado-escalera"), { facil, nota: "Si hoy costó, la forma más fácil te deja practicar la técnica:" });
  } else pintarEscalera($("resultado-escalera"), {});

  const consejos = principales.slice(0, 2);
  $("titulo-consejos").hidden = !consejos.length;
  $("consejos-principales").innerHTML = consejos.map(({ tipo, veces }) => `
    <div class="consejo-principal">
      <span class="consejo-cabecera"><span class="consejo-titulo">${PROBLEMAS[tipo].titulo}</span>
        <span class="consejo-veces">${veces} de ${repeticiones.length}</span></span>
      ${PROBLEMAS[tipo].consejo}
    </div>`).join("");

  // La serie entera: ritmo promedio y si las últimas repeticiones empeoran.
  const serie = resumirSerie(repeticiones);
  $("datos-serie").hidden = ejercicio.isometrico || !repeticiones.length;
  $("datos-serie").innerHTML = serie.ida == null ? "" :
    `<p><strong>Ritmo promedio:</strong> ida ${segundos(serie.ida)} · vuelta ${segundos(serie.vuelta)}</p>`
    + serie.avisos.map((a) => `<p>${a}</p>`).join("");

  const detalle = $("detalle-rep");
  detalle.hidden = true;
  $("toca-rep").hidden = !repeticiones.length;
  $("repeticiones").innerHTML = repeticiones.map((r, i) => `
    <button class="repeticion ${r.problemas.length ? "con-errores" : ""}" data-i="${i}" aria-pressed="false">
      <span>${ejercicio.isometrico ? `${analisis.segundos} s` : `Rep ${r.numero}`}</span><strong>${r.puntaje}</strong>
    </button>`).join("");
  $("repeticiones").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const r = repeticiones[Number(b.dataset.i)];
    $("repeticiones").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    detalle.hidden = false;
    const { ida, vuelta } = ritmo(r);
    detalle.innerHTML = `<h3>${ejercicio.isometrico ? ejercicio.nombre : `Repetición ${r.numero}`}</h3>`
      + (ejercicio.isometrico ? "" : `<p class="ritmo">Ida ${segundos(ida)} · vuelta ${segundos(vuelta)}</p>`)
      + (r.problemas.length
        ? `<ul>${r.problemas.map((p) => `<li><strong>${PROBLEMAS[p.tipo].titulo}.</strong> ${p.detalle}</li>`).join("")}</ul>
           <p class="nota-video">En el video, la parte a corregir se marca en rojo.</p>`
        : "<p>Bien hecha.</p>");
    video.pause();
    // Al momento del error: el punto más bajo, o el final si todos sus errores se miden al terminar.
    const alFinal = r.problemas.length && r.problemas.every((p) => PROBLEMAS[p.tipo].momento === "fin");
    video.currentTime = alFinal ? r.tFin : r.tFondo;
    video.scrollIntoView({ behavior: "smooth", block: "center" });
  }));

  // Esqueleto: verde en las repeticiones bien hechas, mandarina en las que tienen errores.
  const colorDe = (t) => {
    const r = repeticiones.find((x) => t >= x.tInicio && t <= x.tFin);
    if (!r) return COLOR_ESQUELETO.fuera;
    return r.problemas.length ? COLOR_ESQUELETO.conErrores : COLOR_ESQUELETO.bien;
  };
  const canvas = $("esqueleto");
  // Errores marcados en rojo sobre el cuerpo, durante su repetición (los que
  // se miden al terminar, desde el punto más bajo hasta el final).
  const marcasEn = (t) => {
    const r = repeticiones.find((x) => t >= x.tInicio && t <= x.tFin);
    if (!r) return [];
    return r.problemas
      .filter((p) => PROBLEMAS[p.tipo].partes && (PROBLEMAS[p.tipo].momento !== "fin" || t >= r.tFondo))
      .map((p) => ({ partes: PROBLEMAS[p.tipo].partes, texto: PROBLEMAS[p.tipo].titulo }));
  };
  // En el punto más bajo de una repetición bien hecha, el esqueleto entero en verde.
  const brillaEn = (t) => repeticiones.some((r) => !r.problemas.length && r.tFondo != null && Math.abs(t - r.tFondo) <= 0.2);
  const redibujar = () => dibujar(canvas, video, poses, lado, colorDe, marcasEn, brillaEn);
  const bucle = () => {
    redibujar();
    if (!video.paused && !video.ended) {
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(bucle);
      else requestAnimationFrame(bucle);
    }
  };
  video.onplay = bucle;
  video.onseeked = redibujar;
  video.onloadeddata = redibujar;
  prepararCompartir({ poses, lado, analisis, colorDe, marcasEn, brillaEn });
  ir("resultado", { reemplazar: ["analizando", "resultado", "envivo"].includes(pantalla) });
  redibujar();
}

// ---------------------------------------------------------------------------
// Video para compartir (1.34): se arma en el celular y sale sólo si la
// persona lo comparte o lo guarda.

let armado = null; // { control, url, archivo } del video armado o armándose
function cancelarVideo() {
  armado?.control?.abort();
  if (armado?.url) URL.revokeObjectURL(armado.url);
  armado = null;
}
function prepararCompartir(serie) {
  cancelarVideo();
  const hayVideo = !!$("video").getAttribute("src");
  $("compartir").hidden = !hayVideo || !compartir.sePuedeArmar();
  $("armar-video").hidden = false;
  $("armar-video").textContent = "Armar el video";
  $("compartir-texto").textContent = "Tu serie con el esqueleto, las repeticiones y el puntaje encima. Se arma en tu celular mientras se reproduce.";
  $("compartir-progreso").hidden = true;
  $("compartir-listo").hidden = true;
  $("compartir-video").hidden = true;
  $("armar-video").onclick = () => armarParaCompartir(serie);
}
async function armarParaCompartir({ poses, lado, analisis, colorDe, marcasEn, brillaEn }) {
  cancelarVideo();
  const control = new AbortController();
  const este = { control };
  armado = este;
  $("armar-video").hidden = true;
  $("compartir-listo").hidden = true;
  $("compartir-progreso").hidden = false;
  $("compartir-avance").style.width = "0%";
  $("compartir-estado").textContent = "Armando el video… Tarda lo que dura la serie.";
  $("video").pause();
  mantenerPantalla();
  try {
    const blob = await compartir.armarVideo({
      src: $("video").src,
      poses, lado, analisis,
      cuadros: ultimo.cuadros,
      isometrico: !!ejercicio.isometrico,
      nombre: ejercicio.nombre,
      profundidad: profundidades(idEjercicio, ultimo.cuadros),
      colorDe, marcasEn, brillaEn,
      senal: control.signal,
      alProgreso: (f) => {
        if (armado !== este) return;
        $("compartir-avance").style.width = `${Math.round(f * 100)}%`;
        $("compartir-estado").textContent = `Armando el video… ${Math.round(f * 100)} %`;
      },
    });
    if (armado !== este || !blob) return;
    const nombre = compartir.nombreArchivo(ejercicio.nombre, blob.type);
    este.archivo = new File([blob], nombre, { type: blob.type });
    este.url = URL.createObjectURL(blob);
    $("bajar-video").href = este.url;
    $("bajar-video").download = nombre;
    // Menores de edad: el video sólo se guarda en el celular, no se comparte desde la app.
    $("compartir-video").hidden = esMenor(perfil) || !navigator.canShare?.({ files: [este.archivo] });
    $("compartir-progreso").hidden = true;
    $("compartir-listo").hidden = false;
  } catch (error) {
    console.error(error);
    if (armado !== este) return;
    $("compartir-progreso").hidden = true;
    $("armar-video").hidden = false;
    $("armar-video").textContent = "Probar de nuevo";
    $("compartir-texto").textContent = `No pudimos armar el video en este celular.${pruebaEnVivo ? ` (${error.message})` : ""}`;
  } finally {
    if (armado === este || !armado) soltarPantalla();
  }
}
$("compartir-cancelar").addEventListener("click", () => {
  cancelarVideo();
  $("compartir-progreso").hidden = true;
  $("armar-video").hidden = false;
});
$("compartir-video").addEventListener("click", async () => {
  if (!armado?.archivo) return;
  try {
    await navigator.share({ files: [armado.archivo], title: `Mi serie de ${ejercicio.nombre.toLowerCase()} en Movete Bien` });
  } catch (error) {
    if (error.name !== "AbortError") console.error(error);
  }
});

// ---------------------------------------------------------------------------
// Instalar la app (1.38): con el botón del navegador si lo ofrece, o con los
// pasos de Safari en iPhone.

let ofertaInstalar = null;
addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault();
  ofertaInstalar = ev;
  pintarInstalar();
});
addEventListener("appinstalled", () => {
  ofertaInstalar = null;
  pintarInstalar();
});
function comoInstalar() {
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  return instalar.comoInstalar({ ua: navigator.userAgent, standalone, hayOferta: !!ofertaInstalar });
}
function avisoInstalarCerrado() {
  try { return localStorage.getItem("avisoInstalar") === "cerrado"; } catch { return false; }
}
function pintarInstalar() {
  const como = comoInstalar();
  $("aviso-instalar").hidden = !instalar.mostrarAvisoEnInicio({ como, sesiones: sesionesConocidas().length, cerrado: avisoInstalarCerrado() });
  $("aviso-instalar-si").hidden = como !== "boton";
  $("aviso-instalar-texto").textContent = como === "iphone"
    ? `Agregala al inicio del celular y abrila también sin señal. ${instalar.PASOS.iphone}`
    : "Instalá Movete Bien y abrila desde el inicio del celular, también sin señal.";
  $("tuperfil-instalar").hidden = como === "instalada";
}
async function pedirInstalar() {
  const como = comoInstalar();
  if (como === "boton") {
    const oferta = ofertaInstalar;
    ofertaInstalar = null; // el navegador la deja usar una sola vez
    await oferta.prompt();
    const { outcome } = await oferta.userChoice;
    if (outcome === "accepted") cerrarAvisoInstalar();
  } else {
    $("tuperfil-instalar-pasos").textContent = instalar.PASOS[como] ?? "";
    $("tuperfil-instalar-pasos").hidden = false;
  }
  pintarInstalar();
}
function cerrarAvisoInstalar() {
  try { localStorage.setItem("avisoInstalar", "cerrado"); } catch { /* sin almacenamiento */ }
  $("aviso-instalar").hidden = true;
}
$("aviso-instalar-si").addEventListener("click", pedirInstalar);
$("aviso-instalar-no").addEventListener("click", cerrarAvisoInstalar);
$("tuperfil-instalar").addEventListener("click", pedirInstalar);

// ---------------------------------------------------------------------------
// Descanso entre series (1.38): el tiempo sugerido según el perfil, que se
// puede cambiar de a 15 s. Cuenta desde la hora de fin, así no se atrasa si
// se apaga la pantalla; al terminar vibra y avisa por voz.

let segundosDescanso = 60;
let terminaDescanso = null;
let relojDescanso = null;
function prepararDescanso() {
  if (terminaDescanso) return; // si ya está corriendo, que siga
  segundosDescanso = descanso.segundosSugeridos(perfil, disciplina);
  $("descanso-nota").textContent = perfil
    ? `Sugerido para vos: ${descanso.formato(segundosDescanso)}. Cambialo de a 15 segundos.`
    : `Tocá Empezar y te aviso cuando toque la próxima serie.`;
  pintarDescanso();
}
function pintarDescanso() {
  const corriendo = !!terminaDescanso;
  const resto = corriendo ? descanso.falta(terminaDescanso) : segundosDescanso;
  $("descanso-reloj").textContent = descanso.formato(resto);
  $("descanso").classList.toggle("corriendo", corriendo);
  $("descanso").classList.remove("listo");
  $("descanso-empezar").textContent = corriendo ? "Terminar" : "Empezar";
}
function terminarDescanso(llego) {
  clearInterval(relojDescanso);
  relojDescanso = null;
  terminaDescanso = null;
  pintarDescanso();
  if (!llego) return;
  $("descanso").classList.add("listo");
  $("descanso-reloj").textContent = "¡Ya!";
  $("descanso-aviso").textContent = "Terminó el descanso. A la próxima serie.";
  navigator.vibrate?.([200, 100, 200]);
  decir("Listo, a la próxima serie.");
}
$("descanso-empezar").addEventListener("click", () => {
  if (terminaDescanso) return terminarDescanso(false);
  despertarVoz(); // en iPhone la voz solo arranca después de un toque
  terminaDescanso = Date.now() + segundosDescanso * 1000;
  $("descanso-aviso").textContent = `Descanso de ${descanso.formato(segundosDescanso)}.`;
  relojDescanso = setInterval(() => {
    if (descanso.falta(terminaDescanso) <= 0) terminarDescanso(true);
    else pintarDescanso();
  }, 250);
  pintarDescanso();
});
function cambiarDescanso(cambio) {
  if (terminaDescanso) {
    terminaDescanso = Math.max(Date.now() + 1000, terminaDescanso + cambio * 1000);
  } else {
    segundosDescanso = descanso.ajustar(segundosDescanso, cambio);
  }
  pintarDescanso();
}
$("descanso-menos").addEventListener("click", () => cambiarDescanso(-descanso.PASO));
$("descanso-mas").addEventListener("click", () => cambiarDescanso(descanso.PASO));

datos.registrarApertura();
// Lo que se quiso compartir sin señal sale cuando vuelve la conexión.
datos.mandarPendientes();
addEventListener("online", () => datos.mandarPendientes());

// Sin señal la app abre igual (ver sw.js). Solo con https, como en GitHub Pages.
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("./sw.js").catch((error) => console.warn("Sin modo sin señal:", error));
}

// La primera vez: la presentación (si no la vio), la personita y las preguntas.
if (!perfil) {
  primerRecorrido = true;
  empezarPerfil();
  let vista = false;
  try { vista = localStorage.getItem("presentacionVista") === "1"; } catch { /* sin almacenamiento */ }
  pasoPrimeraVez(vista ? "personita" : "presentacion");
} else mostrar("inicio");
