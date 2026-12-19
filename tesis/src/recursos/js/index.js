//------IMPORTACIONES--------
import { alternarSecciones, actualizarEstadoBotones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { aplicarFiltroRoles } from "./modulos/filtrosRoles.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_CHOFERES, URL_USUARIOS } from "./config.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";

//------------VARIABLES-----------------------
const seccionesIndex = ["mi-cuenta", "usuarios-y-permisos"];
const botonesIndex = ".subpestanas [data-seccion]";
const CLAVE_CHOFERES = "choferes";
const CLAVE_USUARIOS = "usuarios";
let usuariosCargados = [];

function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

//------------NAVEGACIÓN----------------------
function mostrarSeccionIndex(idSeccionActiva) {
    alternarSecciones(idSeccionActiva, seccionesIndex);
    actualizarEstadoBotones(botonesIndex, idSeccionActiva);
    aplicarFiltroRoles();
}

function inicializarNavegacionIndex() {
    mostrarSeccionIndex("mi-cuenta");

    const botonesSeccion = document.querySelectorAll(botonesIndex);
    for (let i = 0; i < botonesSeccion.length; i++) {
        botonesSeccion[i].addEventListener("click", () => {
            if (botonesSeccion[i].dataset.seccion) {
                mostrarSeccionIndex(botonesSeccion[i].dataset.seccion);
            }
        });
    }
}

//------------CARGA DE DATOS------------------
async function cargarDatosChoferes() {
    await cargarInicialJson(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    const choferes = await sincronizarJsonConStorage(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    return Array.isArray(choferes) ? choferes : [];
}

async function cargarDatosUsuarios() {
    await cargarInicialJson(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    const usuarios = await sincronizarJsonConStorage(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    return Array.isArray(usuarios) ? usuarios : [];
}

//------------RENDERIZADO TABLA CUENTAS-------
function obtenerClaseEstadoUsuario(estadoTexto) {
    const texto = normalizarTexto(estadoTexto);

    if (texto.includes("inactiv") || texto.includes("bloque") || texto.includes("baja")) {
        return "etiqueta-estado-caducado";
    }
    if (texto.includes("pend")) {
        return "etiqueta-estado-pendiente";
    }
    return "etiqueta-estado-activo";
}

function crearCeldaAcciones(usuario) {
    const celda = document.createElement("td");
    celda.className = "celda-datos";

    celda.innerHTML = `
        <div class="acciones-tabla">
            <button type="button" class="boton-circular" aria-label="Más opciones">
                <span class="mas-opciones" aria-hidden="true">⋮</span>
            </button>
            <div class="menu-opciones" role="menu" hidden>
                <button type="button" class="opcion-menu" role="menuitem" data-accion="editar">Editar</button>
                <button type="button" class="opcion-menu" role="menuitem" data-accion="ver-mas">Ver más</button>
                <button type="button" class="opcion-menu" role="menuitem" data-accion="eliminar">Eliminar</button>
            </div>
        </div>
    `;

    celda.dataset.idUsuario = usuario.id ?? "";
    return celda;
}

function renderizarTablaUsuarios(usuarios) {
    const cuerpoTabla = document.querySelector("#usuarios-y-permisos .cuerpo-tabla");
    if (!cuerpoTabla || !Array.isArray(usuarios)) return;

    cuerpoTabla.innerHTML = "";

    if (usuarios.length === 0) {
        cuerpoTabla.innerHTML = `
            <tr class="filas-datos">
                <td class="celda-datos" colspan="5" style="text-align: center;">
                    No hay cuentas registradas.
                </td>
            </tr>
        `;
        return;
    }

    for (let i = 0; i < usuarios.length; i++) {
        const usuario = usuarios[i] || {};
        const fila = document.createElement("tr");
        fila.className = "filas-datos";
        fila.dataset.id = usuario.id ?? "";

        const nombreCompleto = usuario.nombreCompleto || usuario.nombre || "";
        const nombreUsuario = usuario.nombreUsuario || usuario.usuario || "";
        const rol = usuario.rol || "";
        const estado = usuario.estado || "Activo";
        const claseEstado = obtenerClaseEstadoUsuario(estado);

        fila.innerHTML = `
            <td class="celda-datos">${nombreCompleto}</td>
            <td class="celda-datos">${nombreUsuario}</td>
            <td class="celda-datos">${rol}</td>
            <td class="celda-datos">
                <span class="etiqueta-estado-tabla ${claseEstado}">${estado}</span>
            </td>
        `;

        fila.appendChild(crearCeldaAcciones(usuario));
        cuerpoTabla.appendChild(fila);
    }
}

//------------FORMULARIO Y COMBOS-------------
function alternarCampoChoferPorRol() {
    const selectRol = document.getElementById("rol-sistema");
    const selectChofer = document.getElementById("seleccionar-chofer");
    const contenedorChofer = selectChofer ? selectChofer.closest(".campo-individual") : null;

    if (!selectRol || !selectChofer || !contenedorChofer) return;

    const esChofer = normalizarTexto(selectRol.value) === "chofer";
    contenedorChofer.hidden = !esChofer;
    selectChofer.required = esChofer;

    if (!esChofer) {
        selectChofer.value = "";
    }
}

async function inicializarFormularioUsuarios() {
    const choferes = await cargarDatosChoferes();

    rellenarCombos(
        "#seleccionar-chofer, .js-combo-choferes",
        choferes,
        (ch) => `${ch.nombre || ch.datosPersonales?.nombre || ""} ${ch.apellido || ch.datosPersonales?.apellido || ""}`.trim(),
        "Seleccionar chofer",
        ""
    );

    const formulario = document.getElementById("formulario-roles");
    const selectRol = document.getElementById("rol-sistema");
    const selectChofer = document.getElementById("seleccionar-chofer");
    const inputNombre = document.getElementById("nombre-completo");
    const inputUsuario = document.getElementById("nombre-usuario");
    const inputContrasena = document.getElementById("contrasena-inicial");
    const selectEstado = document.getElementById("estado-cuenta");
    const botonCancelar = document.getElementById("boton-cancelar-cuenta");

    if (selectRol) {
        selectRol.addEventListener("change", alternarCampoChoferPorRol);
        alternarCampoChoferPorRol();
    }

    if (selectChofer) {
        selectChofer.addEventListener("change", () => {
            const nombreSeleccionado = selectChofer.value;
            if (!nombreSeleccionado) return;

            if (inputNombre) inputNombre.value = nombreSeleccionado;
            if (inputUsuario) {
                inputUsuario.value = normalizarTexto(nombreSeleccionado).replace(/\s+/g, "");
            }
        });
    }

    if (botonCancelar && formulario) {
        botonCancelar.addEventListener("click", () => {
            formulario.reset();
            alternarCampoChoferPorRol();
        });
    }

    if (formulario) {
        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();

            const rolTexto = selectRol?.value === "chofer" ? "Chofer" : (selectRol?.value || "");
            const nuevoId = usuariosCargados.length > 0
                ? Math.max(...usuariosCargados.map((u) => Number(u.id) || 0)) + 1
                : 1;

            const nuevoUsuario = {
                id: nuevoId,
                nombreCompleto: (inputNombre?.value || "").trim(),
                nombreUsuario: (inputUsuario?.value || "").trim(),
                contrasena: inputContrasena?.value || "",
                rol: rolTexto,
                estado: selectEstado?.value || "Activo"
            };

            usuariosCargados.push(nuevoUsuario);
            localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuariosCargados));

            renderizarTablaUsuarios(usuariosCargados);
            formulario.reset();
            alternarCampoChoferPorRol();
        });
    }
}

//------------ACCIONES TABLA------------------
function verUsuario(usuario) {
    console.log("Ver usuario:", usuario);
}

function editarUsuario(usuario) {
    console.log("Editar usuario:", usuario);
}

function inicializarAccionesUsuarios() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_USUARIOS,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                usuariosCargados = listaActualizada;
            } else {
                const guardados = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || "[]");
                usuariosCargados = Array.isArray(guardados) ? guardados : (guardados.usuarios || []);
            }
            renderizarTablaUsuarios(usuariosCargados);
        },
        alVer: verUsuario,
        alEditar: editarUsuario
    });
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionIndex();
    inicializarAccionesUsuarios();
    await inicializarFormularioUsuarios();

    usuariosCargados = await cargarDatosUsuarios();
    renderizarTablaUsuarios(usuariosCargados);
});
