// Pantallas de la app y el recorrido: (la primera vez, unas preguntas) →
// inicio con las disciplinas → ejercicios → tutorial → video → análisis → resultado.
// Pensada para usarla con el celular en la mano, en el gimnasio: los botones
// importantes abajo, al alcance del pulgar, y el botón "atrás" del celular
// vuelve a la pantalla anterior (no cierra la app).

import { prepararCuadros } from "./geometria.js";
import { revisarToma } from "./calidad.js";
import { EJERCICIOS, GRUPOS, ORIENTACION, DISCIPLINAS } from "./ejercicios.js";
import { estimarPoses } from "./pose.js";
import { suavizarPoses } from "./suavizado.js";
import { resumirSerie, ritmo } from "./serie.js";
import { guardar as guardarSesion, sesiones as leerSesiones, comparar as compararSesion, borrar as borrarHistorial } from "./historial.js";
import { dibujar } from "./dibujo.js";
import { animar } from "./animacion.js";
import { VERSION } from "./version.js";
import * as datos from "./datos.js";
import { PREGUNTAS, completo, sugerirDisciplina, armarSemana, hoyEnSemana, NOMBRE_DIA, DIA_CORTO } from "./perfil.js";

const $ = (id) => document.getElementById(id);
const PANTALLAS = ["perfil", "permiso", "tuperfil", "inicio", "ejercicios", "historial", "variantes", "tutorial", "analizando", "resultado"];
const COLOR_ESQUELETO = { fuera: "#C9CED6", bien: "#34C9A0", conErrores: "#FF9F1C" };
// El color de fondo sale de la hoja de estilos (cambia con el modo claro u oscuro).
const colorFondo = () => getComputedStyle(document.body).getPropertyValue("--fondo").trim() || "#F5F2EC";
let ejercicio = EJERCICIOS.sentadilla;
let idEjercicio = "sentadilla";
let pantalla = "inicio";
let pararAnimacion = () => {};
let ultimo = null; // el último video analizado, para analizarlo como otra variante

document.querySelectorAll("[data-version]").forEach((e) => { e.textContent = `v${VERSION}`; });

// ---------------------------------------------------------------------------
// Navegación. Cada pantalla es una entrada del historial del navegador: así
// el botón "atrás" de Android (y el gesto de iPhone) vuelve a la anterior.
// "analizando" se reemplaza por el resultado: no es un lugar al que volver.

function mostrar(id) {
  pantalla = id;
  for (const p of PANTALLAS) $(p).hidden = p !== id;
  document.body.dataset.pantalla = id;
  $("volver").hidden = id === "inicio" || (id === "perfil" && pasoPerfil === 0 && profundidad() === 0);
  $("ir-historial").hidden = id !== "inicio" || !leerSesiones().length;
  $("cambiar-tema").hidden = !["inicio", "ejercicios", "historial", "tuperfil"].includes(id);
  // La barra del navegador toma el color de la pantalla.
  document.querySelector('meta[name="theme-color"]').content = id === "tutorial" ? colorEjercicio() : colorFondo();
  if (id !== "analizando") pararAnimacion();
  if (id !== "resultado") $("video").pause();
  if (id === "inicio") mostrarInicio();
  if (id === "historial") mostrarHistorial();
  if (id === "perfil") mostrarPerfil();
  if (id === "tuperfil") mostrarTuPerfil();
  ajustarTitulos();
  window.scrollTo(0, 0);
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
  let destino = estado.pantalla;
  // Hacia adelante no se vuelve a "analizando": se muestra el tutorial.
  if (destino === "analizando") destino = "tutorial";
  if (destino === "ejercicios" && DISCIPLINAS[estado.disciplina]) elegirDisciplina(estado.disciplina);
  if (destino === "perfil") empezarPerfil();
  if (destino === "tutorial" && EJERCICIOS[estado.ejercicio] && !["tutorial", "resultado", "analizando"].includes(pantalla)) {
    elegirEjercicio(estado.ejercicio);
  }
  mostrar(destino);
});

$("volver").addEventListener("click", () => {
  // En las preguntas, "atrás" vuelve a la pregunta anterior.
  if (pantalla === "perfil" && pasoPerfil > 0) {
    pasoPerfil -= 1;
    mostrar("perfil");
  } else history.back();
});
$("ir-inicio").addEventListener("click", () => history.go(-profundidad()));
$("ir-historial").addEventListener("click", () => ir("historial"));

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
  const aviso = $("aviso-tema");
  aviso.textContent = `Modo ${NOMBRE_TEMA[tema]}`;
  aviso.hidden = false;
  clearTimeout(ocultarAvisoTema);
  ocultarAvisoTema = setTimeout(() => { aviso.hidden = true; }, 1800);
});
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
  if (temaElegido() === "auto") document.querySelector('meta[name="theme-color"]').content = colorFondo();
});
mostrarBotonTema();
$("ver-historial").addEventListener("click", () => ir("historial"));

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

function mostrarInicio() {
  mostrarDisciplinas();
  mostrarSemana();
  $("editar-perfil-texto").textContent = perfil ? "Tu perfil" : "Contanos sobre vos";
  const lista = sesionesConocidas();
  const s = lista[0];
  $("seguir").hidden = !s;
  $("ver-historial").hidden = !lista.length;
  $("cantidad-sesiones").textContent = lista.length;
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
  $("lista-disciplinas").innerHTML = Object.entries(DISCIPLINAS).map(([id, d]) => {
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
}
$("lista-disciplinas").addEventListener("click", (ev) => {
  const b = ev.target.closest(".disciplina-tarjeta");
  if (!b) return;
  elegirDisciplina(b.dataset.disciplina);
  ir("ejercicios");
});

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

// La semana sugerida: los días, lo que toca hoy (o el próximo día) y cuánto hacer.
const chipEjercicio = (clave) => `<button class="chip-ejercicio" data-${GRUPOS[clave] ? "grupo" : "ejercicio"}="${clave}">${nombreDe(clave)}</button>`;
function mostrarSemana() {
  const d = DISCIPLINAS[disciplina];
  const semana = armarSemana(perfil, disciplina, d.ejercicios);
  $("semana").hidden = !semana;
  if (!semana) return;
  const hoy = new Date().getDay();
  const toca = hoyEnSemana(semana, hoy);
  const entrena = new Set(semana.dias.map((x) => x.dia));
  $("semana").style.setProperty("--color", d.color);
  $("semana").innerHTML = `
    <p class="seguir-rotulo">Tu semana de ${d.nombre}</p>
    <div class="semana-dias">${[1, 2, 3, 4, 5, 6, 0].map((n) => `
      <span class="semana-dia${entrena.has(n) ? " entrena" : ""}${n === hoy ? " hoy" : ""}">${DIA_CORTO[n]}</span>`).join("")}</div>
    <p class="semana-hoy">${toca.hoy ? "Hoy toca" : `Hoy descansás. El ${NOMBRE_DIA[toca.dia].toLowerCase()} toca`}</p>
    <div class="semana-ejercicios">${toca.ejercicios.map(chipEjercicio).join("")}</div>
    <p class="semana-dosis">${semana.dosis}${semana.consejo ? ` ${semana.consejo}` : ""}</p>`;
}

// ---------------------------------------------------------------------------
// Perfil: una pregunta por pantalla. La primera vez aparece antes del inicio;
// después se cambia desde el inicio. "Ahora no" la saltea.

let perfil = null;
let perfilVisto = false;
try {
  perfil = JSON.parse(localStorage.getItem("perfil") ?? "null");
  perfilVisto = localStorage.getItem("perfilVisto") === "1";
} catch { /* sin almacenamiento */ }
if (!completo(perfil)) perfil = null;
let pasoPerfil = 0;
let borrador = {};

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
  $("perfil-intro").hidden = pasoPerfil !== 0;
  $("perfil-opciones").innerHTML = q.opciones.map((o, i) => `
    <button class="opcion" role="radio" aria-checked="${borrador[q.id] === o.valor}" data-indice="${i}">${o.texto}</button>`).join("");
  $("perfil-omitir").textContent = perfil ? "Dejar como estaba" : "Ahora no";
  ajustarTitulos();
}
function salirDelPerfil() {
  perfilVisto = true;
  try { localStorage.setItem("perfilVisto", "1"); } catch { /* sin almacenamiento */ }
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
  borrador[q.id] = q.opciones[Number(b.dataset.indice)].valor;
  if (pasoPerfil < PREGUNTAS.length - 1) {
    pasoPerfil += 1;
    mostrar("perfil");
    return;
  }
  perfil = { ...borrador };
  try { localStorage.setItem("perfil", JSON.stringify(perfil)); } catch { /* sin almacenamiento */ }
  // La semana arranca con la disciplina sugerida.
  elegirDisciplina(sugerirDisciplina(perfil).id);
  // La primera vez, el permiso para compartir; después solo se manda (si hay permiso).
  if (datos.permiso() === null) {
    history.replaceState({ pantalla: "permiso", n: profundidad() }, "");
    mostrar("permiso");
    return;
  }
  datos.registrar("perfil", datos.datosPerfil(perfil, disciplina));
  salirDelPerfil();
});
$("perfil-omitir").addEventListener("click", salirDelPerfil);
$("editar-perfil").addEventListener("click", () => {
  if (perfil) return ir("tuperfil");
  empezarPerfil();
  ir("perfil");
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

function mostrarTuPerfil() {
  const lista = sesionesConocidas();
  const hace7 = Date.now() - 7 * 864e5;
  const diasSemana = new Set(lista.filter((s) => new Date(s.fecha) >= hace7).map((s) => new Date(s.fecha).toDateString())).size;
  const totalReps = lista.reduce((t, s) => t + (s.reps ?? 0), 0);
  const cifras = [
    [lista.length, lista.length === 1 ? "sesión" : "sesiones"],
    [totalReps, "repeticiones"],
    [perfil ? `${diasSemana}/${perfil.dias}` : diasSemana, "días esta semana"],
  ];
  $("tuperfil-progreso").innerHTML = cifras.map(([n, t]) => `
    <div class="cifra"><strong>${n}</strong><span>${t}</span></div>`).join("");
  $("tuperfil-respuestas").innerHTML = perfil
    ? PREGUNTAS.map((q) => `<div><dt>${q.corto ?? q.titulo}</dt><dd>${q.opciones.find((o) => o.valor === perfil[q.id])?.texto ?? "–"}</dd></div>`).join("")
    : `<div><dd>Todavía no respondiste las preguntas.</dd></div>`;
  $("tuperfil-editar-texto").textContent = perfil ? "Cambiar tus respuestas" : "Contanos sobre vos";
  $("tuperfil-compartir").checked = datos.permiso() === "si";
  $("tuperfil-email").value = datos.emailGuardado() ?? "";
  $("tuperfil-email-aviso").hidden = true;
  $("tuperfil-borrar-aviso").hidden = true;
  confirmarBorrado = false;
  $("tuperfil-borrar").textContent = "Borrar lo que compartí";
}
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
  const b = ev.target.closest(".tarjeta, .chip-ejercicio");
  if (!b) return;
  if (b.dataset.grupo) {
    elegirGrupo(b.dataset.grupo);
    ir("variantes");
  } else {
    elegirEjercicio(b.dataset.ejercicio);
    ir("tutorial");
  }
});

// ---------------------------------------------------------------------------
// Tutorial: lo mínimo para filmar bien arriba, la técnica en pestañas y los
// botones de grabar abajo, siempre a la vista.

const PESTANAS = ["pasos", "errores", "filmar"];
function elegirPestana(nombre) {
  for (const p of PESTANAS) {
    $(`tab-${p}`).setAttribute("aria-selected", String(p === nombre));
    $(`panel-${p}`).hidden = p !== nombre;
  }
}
PESTANAS.forEach((p) => $(`tab-${p}`).addEventListener("click", () => elegirPestana(p)));
$("preparacion").addEventListener("click", () => {
  elegirPestana("filmar");
  $("tab-filmar").scrollIntoView({ behavior: "smooth", block: "start" });
});

const CELULAR = {
  vertical: { texto: "Celular parado", dibujo: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>' },
  horizontal: { texto: "Celular acostado", dibujo: '<rect x="2.5" y="7" width="19" height="10" rx="2.5"/><path d="M18.5 11v2"/>' },
};

function elegirEjercicio(id) {
  idEjercicio = id;
  ejercicio = EJERCICIOS[id];
  document.body.style.setProperty("--ejercicio", colorEjercicio());
  $("tutorial-titulo").textContent = ejercicio.nombre;
  $("tutorial-resumen").textContent = ejercicio.resumen;
  const celular = CELULAR[ejercicio.orientacion] ?? CELULAR.vertical;
  $("prep-celular").innerHTML = celular.dibujo;
  $("prep-orientacion").textContent = celular.texto;
  $("pasos").innerHTML = ejercicio.pasos.map((p, i) => `
    <li class="${i === ejercicio.pasoClave ? "clave" : ""}"><span class="paso-numero">${i + 1}</span><span>${p}</span></li>`).join("");
  // Los errores que revisamos salen de la misma lista que usa el análisis.
  $("lista-errores").innerHTML = Object.values(ejercicio.problemas)
    .map((p) => `<li><strong>${p.titulo}</strong>${p.consejo}</li>`).join("");
  $("no-revisamos").innerHTML = `<strong>No revisamos:</strong> ${ejercicio.noRevisamos}`;
  $("consejos-filmacion").innerHTML = [ORIENTACION[ejercicio.orientacion], ...ejercicio.consejosFilmacion]
    .filter(Boolean).map((c) => `<li>${c}</li>`).join("");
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

for (const id of ["grabar", "elegir", "elegir-otro"]) {
  $(id).addEventListener("change", (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // permite elegir el mismo archivo otra vez
    if (archivo) analizar(archivo);
  });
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
  if (/fetch|network/i.test(error.message)) return "No pudimos descargar el modelo de análisis. Revisá la conexión a internet y probá otra vez.";
  return "Algo falló al procesar el video en este celular.";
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
  pararAnimacion = animar($("animacion"), idEjercicio);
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
    const crudas = await estimarPoses(video, (f) => {
      if (enCurso?.id !== id) return;
      etapa("cuadros");
      $("estado").textContent = "";
      progreso(f);
    }, modo, control.signal);
    if (enCurso?.id !== id) return;
    etapa("reps");
    // Huecos cortos rellenados y temblor del modelo suavizado (ver suavizado.js).
    const poses = suavizarPoses(crudas);
    if (!poses.some((p) => p.landmarks)) {
      throw Object.assign(new Error("no encontramos a nadie en el video"), { sinPersona: true });
    }
    // window.forzarVista ("2d" o "3d") es solo para las pruebas.
    const { cuadros, lado, vista } = prepararCuadros(poses, video.videoWidth, video.videoHeight, { forzar: window.forzarVista });
    ultimo = { poses, lado, cuadros, vista, toma: revisarToma(cuadros, vista), idSesion: null };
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
  elegirPestana("filmar");
  history.back(); // al tutorial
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
  window.ultimoAnalisis = { ejercicio: ejercicio.nombre, toma, analisis, lado, otraVariante, vista, cuadros: poses.length, cuadros3d: poses.filter((p) => p.mundo).length }; // para las pruebas y para depurar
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
  const redibujar = () => dibujar(canvas, video, poses, lado, colorDe, marcasEn);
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
  ir("resultado", { reemplazar: pantalla === "analizando" || pantalla === "resultado" });
  redibujar();
}

datos.registrarApertura();

// La primera vez, las preguntas antes del inicio.
if (!perfil && !perfilVisto) {
  empezarPerfil();
  history.replaceState({ pantalla: "perfil", n: 0 }, "");
  mostrar("perfil");
} else mostrar("inicio");
