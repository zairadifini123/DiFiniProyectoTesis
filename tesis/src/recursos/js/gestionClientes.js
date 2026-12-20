//------IMPORTACIONES--------
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_CLIENTES, URL_OBRAS_SOCIALES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";

//------------VARIABLES-----------------------
const seccionesClientes = ["ver-clientes", "agregar-clientes"];
const CLAVE_CLIENTES = "clientes";
let clientesCargados = [];
let documentacionClientes = [];

//------------NAVEGACIÓN----------------------
function inicializarNavegacionClientes() {
    alternarSecciones("ver-clientes", seccionesClientes);

    const botonAgregar = document.getElementById("btn-agregar-cliente");
    const vinculoVolver = document.querySelector('#agregar-clientes [data-seccion="ver-clientes"]');

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-clientes", seccionesClientes);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-clientes", seccionesClientes);
        });
    }
}

//------------CARGA DE DATOS------------------
async function cargarDatosClientes() {
    await cargarInicialJson(CLAVE_CLIENTES, URL_CLIENTES, "clientes");
    const clientes = await sincronizarJsonConStorage(CLAVE_CLIENTES, URL_CLIENTES, "clientes");
    return Array.isArray(clientes) ? clientes : [];
}

//------------RENDERIZADO TABLA---------------
function renderizarTablaClientes(clientes) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(clientes)) return;

    cuerpoTabla.innerHTML = "";

    if (clientes.length === 0) {
        renderizarFilaVaciaTabla(cuerpoTabla, 5, "No se encontraron clientes con los filtros seleccionados.");
    } else {
        for (let i = 0; i < clientes.length; i++) {
            const cliente = clientes[i] || {};
            const datosPersonales = cliente.datosPersonales || {};
            const datosTraslado = cliente.datosTraslado || {};
            const obraSocialObj = cliente.obraSocial || {};

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = cliente.id ?? "";

            const nombreCompleto = `${datosPersonales.nombre || ""} ${datosPersonales.apellido || ""}`.trim();
            const dni = datosPersonales.dni || "";
            const obraSocial = obraSocialObj.nombre || "";
            const estado = datosTraslado.estadoTraslado || datosTraslado.estado || "";

            fila.innerHTML = `
                <td class="celda-datos">${nombreCompleto}</td>
                <td class="celda-datos">${dni}</td>
                <td class="celda-datos">${obraSocial}</td>
                <td class="celda-datos">${estado}</td>
            `;

            fila.appendChild(crearCeldaAccionesComun(cliente.id, "idCliente"));
            cuerpoTabla.appendChild(fila);
        }
    }

    if (etiquetaCantidad) {
        etiquetaCantidad.textContent = `Mostrando ${clientes.length} de ${clientesCargados.length} clientes`;
    }
}

//------------BUSCADOR Y FILTROS--------------
function obtenerCamposCliente(cliente) {
    const datosPersonales = cliente.datosPersonales || {};
    const obraSocialObj = cliente.obraSocial || {};
    return [
        `${datosPersonales.nombre || ""} ${datosPersonales.apellido || ""}`,
        datosPersonales.dni,
        obraSocialObj.nombre
    ];
}

function actualizarTablaClientes() {
    const selectObraSocial = document.getElementById("obras-sociales");
    const selectEstado = document.getElementById("estado-traslado");
    const input = document.getElementById("buscador");

    const obraSeleccionada = selectObraSocial ? selectObraSocial.value : "todos";
    const estadoSeleccionado = selectEstado ? selectEstado.value : "todos";
    const texto = input ? input.value : "";

    const porObra = esOpcionTodos(obraSeleccionada)
        ? clientesCargados
        : filtrarPorCombo(clientesCargados, obraSeleccionada, (c) => c.obraSocial?.nombre);

    const porEstado = esOpcionTodos(estadoSeleccionado)
        ? porObra
        : filtrarPorCombo(
            porObra,
            estadoSeleccionado,
            (c) => normalizarTexto(c.datosTraslado?.estadoTraslado || c.datosTraslado?.estado)
        );

    const visibles = buscarPorTexto(porEstado, texto, obtenerCamposCliente);

    renderizarTablaClientes(visibles);
}

function inicializarBuscadorYFiltrosClientes() {
    const formulario = document.querySelector(".formulario-buscador");
    const input = document.getElementById("buscador");
    const selectObraSocial = document.getElementById("obras-sociales");
    const selectEstado = document.getElementById("estado-traslado");

    if (formulario) {
        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
        });
    }
    if (input) {
        input.addEventListener("input", actualizarTablaClientes);
    }
    if (selectObraSocial) {
        selectObraSocial.addEventListener("change", actualizarTablaClientes);
    }
    if (selectEstado) {
        selectEstado.addEventListener("change", actualizarTablaClientes);
    }
}

//------------ALERTAS DE ESTADO---------------
function construirAlertasClientes(clientes) {
    const alertas = [];

    for (const cliente of Array.isArray(clientes) ? clientes : []) {
        const personal = cliente?.datosPersonales || {};
        const obraSocialNombre = cliente?.obraSocial?.nombre || cliente?.documentacionCompletada?.obraSocial || "";
        const nombreCompleto = `${personal.nombre || ""} ${personal.apellido || ""}`.trim() || "Sin nombre";

        const documentos = Array.isArray(cliente?.documentacionCompletada?.documentos)
            ? cliente.documentacionCompletada.documentos
            : [];
        const tieneDocumentacionCompleta = Boolean(cliente?.documentacionCompletada?.completa);

        if (documentos.length === 0 && !tieneDocumentacionCompleta) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: ${nombreCompleto} no tiene documentación cargada${obraSocialNombre ? ` para ${obraSocialNombre}` : ""}.`
            });
        }
    }

    return alertas;
}

function actualizarAlertasClientes() {
    renderizarAlertasEstado("alertas-estado", construirAlertasClientes(clientesCargados));
}

//------------ACCIONES------------------------
function verCliente(cliente) {
    console.log("Ver cliente:", cliente);
}

function editarCliente(cliente) {
    console.log("Editar cliente:", cliente);
}

function inicializarAccionesClientes() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_CLIENTES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                clientesCargados = listaActualizada;
            } else {
                const guardados = JSON.parse(localStorage.getItem(CLAVE_CLIENTES) || "[]");
                clientesCargados = Array.isArray(guardados) ? guardados : (guardados.clientes || []);
            }
            documentacionClientes = construirDocumentacionClientes(clientesCargados);
            actualizarComboClientes();
            actualizarTablaClientes();
            actualizarDocumentacionClientes();
            actualizarAlertasClientes();
        },
        alVer: verCliente,
        alEditar: editarCliente
    });
}

//------------CARGAR COMBOS-------------------
async function cargarObrasSociales() {
    await cargarInicialJson("obrasSociales", URL_OBRAS_SOCIALES, "obrasSociales");
    const lista = await sincronizarJsonConStorage("obrasSociales", URL_OBRAS_SOCIALES, "obrasSociales");
    return Array.isArray(lista) ? lista : [];
}

function actualizarComboClientes() {
    rellenarCombos(
        "#clientes",
        clientesCargados,
        (c) => `${c.datosPersonales?.nombre || ""} ${c.datosPersonales?.apellido || ""}`.trim(),
        "Todos los clientes",
        "todas"
    );
}

async function actualizarCombosObrasSociales() {
    const obras = await cargarObrasSociales();
    const obtenerNombre = (os) => os.datosGenerales?.nombre || os.nombre;

    rellenarCombos(".js-combo-obras-sociales", obras, obtenerNombre, "Todas las obras sociales", "todos");
    rellenarCombos("#obraSocialCliente", obras, obtenerNombre, "Seleccionar obra social", "");
}

//------------DOCUMENTACIÓN GUARDADA-----------
function construirDocumentacionClientes(clientes) {
    const items = [];

    for (const cliente of clientes) {
        const personal = cliente?.datosPersonales || {};
        const clienteId = String(cliente?.id ?? "");
        const clienteNombre = `${personal.nombre || ""} ${personal.apellido || ""}`.trim();
        const obraSocial = cliente?.obraSocial?.nombre || cliente?.documentacionCompletada?.obraSocial || "";
        const documentos = cliente?.documentacionCompletada?.documentos || [];

        for (const doc of documentos) {
            if (!doc?.archivo) continue;

            items.push({
                clienteId,
                clienteNombre,
                obraSocial,
                grupoDocumentacion: doc.grupoDocumentacion || "",
                nombreDocumentacion: doc.nombreDocumentacion || "",
                archivo: doc.archivo
            });
        }
    }

    return items;
}

function obtenerCamposDocumentacionClientes(item) {
    return [
        item.clienteNombre,
        item.obraSocial,
        item.grupoDocumentacion,
        item.nombreDocumentacion,
        item.archivo
    ];
}

function actualizarDocumentacionClientes() {
    const obraSeleccionada = document.getElementById("obras-sociales-documentacion")?.value || "todos";
    const clienteSeleccionado = document.getElementById("clientes")?.value || "todas";
    const textoBuscado = document.getElementById("buscador-documentacion")?.value || "";

    const porObra = esOpcionTodos(obraSeleccionada)
        ? documentacionClientes
        : filtrarPorCombo(documentacionClientes, obraSeleccionada, (item) => item.obraSocial);

    const porCliente = esOpcionTodos(clienteSeleccionado)
        ? porObra
        : filtrarPorCombo(porObra, clienteSeleccionado, (item) => item.clienteNombre);

    const visibles = buscarPorTexto(porCliente, textoBuscado, obtenerCamposDocumentacionClientes);
    renderizarListaDocumentacion(
        "documentacion-guardada",
        visibles,
        (item) => `${item.nombreDocumentacion} - ${item.clienteNombre}`
    );
}

function inicializarFiltrosDocumentacion() {
    const selectObra = document.getElementById("obras-sociales-documentacion");
    const selectCliente = document.getElementById("clientes");
    const inputBuscador = document.getElementById("buscador-documentacion");

    selectObra?.addEventListener("change", actualizarDocumentacionClientes);
    selectCliente?.addEventListener("change", actualizarDocumentacionClientes);
    inputBuscador?.addEventListener("input", actualizarDocumentacionClientes);
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionClientes();
    inicializarAccionesClientes();
    inicializarBuscadorYFiltrosClientes();
    inicializarFiltrosDocumentacion();

    clientesCargados = await cargarDatosClientes();
    documentacionClientes = construirDocumentacionClientes(clientesCargados);

    actualizarComboClientes();
    await actualizarCombosObrasSociales();
    actualizarTablaClientes();
    actualizarDocumentacionClientes();
    actualizarAlertasClientes();
});
