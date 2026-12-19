//------IMPORTACIONES--------
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_CHOFERES } from "./config.js";
import { buscarPorTexto, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";

//------------VARIABLES-----------------------
const seccionesChoferes = ["ver-choferes", "agregar-chofer"];
const CLAVE_CHOFERES = "choferes";
let choferesCargados = [];

function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

//------------NAVEGACIÓN----------------------
function inicializarNavegacionChoferes() {
    alternarSecciones("ver-choferes", seccionesChoferes);

    const botonAgregar = document.getElementById("btn-agregar-chofer");
    const vinculoVolver = document.querySelector('#agregar-chofer [data-seccion="ver-choferes"]');
    const botonCancelar = document.getElementById("boton-cancelar-chofer");

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-chofer", seccionesChoferes);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-choferes", seccionesChoferes);
        });
    }

    if (botonCancelar) {
        botonCancelar.addEventListener("click", () => {
            alternarSecciones(botonCancelar.dataset.seccion || "ver-choferes", seccionesChoferes);
        });
    }
}

//------------CARGA DE DATOS------------------
async function cargarDatosChoferes() {
    await cargarInicialJson(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    const choferes = await sincronizarJsonConStorage(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    return Array.isArray(choferes) ? choferes : [];
}

//------------RENDERIZADO TABLA---------------
function obtenerClaseEstadoDocumentacion(estadoTexto) {
    const texto = normalizarTexto(estadoTexto);

    if (
        texto.includes("caduc") ||
        texto.includes("vencid") ||
        texto.includes("bloque") ||
        texto.includes("inactiv") ||
        texto.includes("baja")
    ) {
        return "etiqueta-estado-caducado";
    }
    if (
        texto.includes("vence") ||
        texto.includes("pendiente") ||
        texto.includes("por vencer") ||
        texto.includes("revision")
    ) {
        return "etiqueta-estado-pendiente";
    }
    return "etiqueta-estado-activo";
}

function crearCeldaAcciones(chofer) {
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

    celda.dataset.idChofer = chofer.id ?? "";
    return celda;
}

function renderizarTablaChoferes(choferes) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(choferes)) return;

    cuerpoTabla.innerHTML = "";

    if (choferes.length === 0) {
        cuerpoTabla.innerHTML = `
            <tr class="filas-datos">
                <td class="celda-datos" colspan="6" style="text-align: center;">
                    No se encontraron choferes con los filtros seleccionados.
                </td>
            </tr>
        `;
    } else {
        for (let i = 0; i < choferes.length; i++) {
            const chofer = choferes[i] || {};
            const datosPersonales = chofer.datosPersonales || {};
            const datosOperativos = chofer.datosOperativos || {};
            const documentacion = chofer.documentacion || {};

            const nombre = chofer.nombre || datosPersonales.nombre || "";
            const apellido = chofer.apellido || datosPersonales.apellido || "";
            const nombreCompleto = `${nombre} ${apellido}`.trim() || "Sin nombre";

            const telefono = chofer.telefono || datosPersonales.telefono || "-";
            const vehiculo = chofer.vehiculo || datosOperativos.vehiculo || "-";
            const estadoDocumentacion = chofer.estadoDocumentacion || documentacion.estado || "Vigente";
            const estadoOperativo = chofer.estadoOperativo || datosOperativos.estadoOperativo || "-";
            const claseEstado = obtenerClaseEstadoDocumentacion(estadoDocumentacion);

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = chofer.id ?? "";

            fila.innerHTML = `
                <td class="celda-datos">${nombreCompleto}</td>
                <td class="celda-datos">${telefono}</td>
                <td class="celda-datos">${vehiculo}</td>
                <td class="celda-datos">
                    <span class="etiqueta-estado-tabla ${claseEstado}">${estadoDocumentacion}</span>
                </td>
                <td class="celda-datos">${estadoOperativo}</td>
            `;

            fila.appendChild(crearCeldaAcciones(chofer));
            cuerpoTabla.appendChild(fila);
        }
    }

    if (etiquetaCantidad) {
        etiquetaCantidad.textContent = `Mostrando ${choferes.length} de ${choferesCargados.length} choferes`;
    }
}

//------------BUSCADOR Y FILTROS--------------
function obtenerCamposChofer(chofer) {
    const datosPersonales = chofer.datosPersonales || {};
    const datosOperativos = chofer.datosOperativos || {};
    const nombre = chofer.nombre || datosPersonales.nombre || "";
    const apellido = chofer.apellido || datosPersonales.apellido || "";

    return [
        `${nombre} ${apellido}`,
        chofer.dni || datosPersonales.dni,
        chofer.telefono || datosPersonales.telefono,
        chofer.vehiculo || datosOperativos.vehiculo,
        chofer.estadoDocumentacion,
        chofer.estadoOperativo || datosOperativos.estadoOperativo
    ];
}

function evaluarFiltroChofer(chofer, valorFiltro) {
    const estadoDoc = normalizarTexto(chofer.estadoDocumentacion || chofer.documentacion?.estado);
    const estadoOp = normalizarTexto(chofer.estadoOperativo || chofer.datosOperativos?.estadoOperativo);

    if (valorFiltro === "habilitados") {
        return estadoOp === "activo" && !estadoDoc.includes("caduc") && !estadoDoc.includes("vencid") && !estadoDoc.includes("bloque");
    }
    if (valorFiltro === "doc por vencer" || valorFiltro === "doc. por vencer") {
        return estadoDoc.includes("vence") || estadoDoc.includes("por vencer") || estadoDoc.includes("pendiente");
    }
    if (valorFiltro === "bloqueados/vencidos" || valorFiltro === "bloqueados vencidos") {
        return estadoDoc.includes("caduc") || estadoDoc.includes("vencid") || estadoDoc.includes("bloque") || estadoOp === "inactivo";
    }
    return true;
}

function actualizarTablaChoferes() {
    const input = document.getElementById("buscador");
    const texto = input ? input.value : "";

    const porFiltro = filtrarPorRadio(choferesCargados, "filtro-choferes", evaluarFiltroChofer);
    const visibles = buscarPorTexto(porFiltro, texto, obtenerCamposChofer);

    renderizarTablaChoferes(visibles);
}

function inicializarBuscadorYFiltrosChoferes() {
    const formulario = document.querySelector(".formulario-buscador");
    const input = document.getElementById("buscador");
    const radios = document.querySelectorAll('input[name="filtro-choferes"]');

    if (formulario) {
        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
        });
    }
    if (input) {
        input.addEventListener("input", actualizarTablaChoferes);
    }
    for (let i = 0; i < radios.length; i++) {
        radios[i].addEventListener("change", actualizarTablaChoferes);
    }
}

//------------ACCIONES------------------------
function verChofer(chofer) {
    console.log("Ver chofer:", chofer);
}

function editarChofer(chofer) {
    console.log("Editar chofer:", chofer);
}

function inicializarAccionesChoferes() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_CHOFERES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                choferesCargados = listaActualizada;
            } else {
                const guardados = JSON.parse(localStorage.getItem(CLAVE_CHOFERES) || "[]");
                choferesCargados = Array.isArray(guardados) ? guardados : (guardados.choferes || []);
            }
            actualizarComboChoferes();
            actualizarTablaChoferes();
        },
        alVer: verChofer,
        alEditar: editarChofer
    });
}

//------------CARGAR COMBOS-------------------
function actualizarComboChoferes() {
    rellenarCombos(
        "#choferes, .js-combo-choferes",
        choferesCargados,
        (ch) => `${ch.nombre || ch.datosPersonales?.nombre || ""} ${ch.apellido || ch.datosPersonales?.apellido || ""}`.trim(),
        "Todos los choferes",
        "todos"
    );
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionChoferes();
    inicializarAccionesChoferes();
    inicializarBuscadorYFiltrosChoferes();

    choferesCargados = await cargarDatosChoferes();
    actualizarComboChoferes();
    actualizarTablaChoferes();
});