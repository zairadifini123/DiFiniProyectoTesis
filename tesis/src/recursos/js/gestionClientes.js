//------IMPORTACIONES--------
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_CLIENTES, URL_OBRAS_SOCIALES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";

//------------VARIABLES-----------------------
const seccionesClientes = ["ver-clientes", "agregar-clientes"];
const CLAVE_CLIENTES = "clientes";
let clientesCargados = [];

function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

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
function obtenerClaseEstadoCliente(estadoTexto) {
    const texto = normalizarTexto(estadoTexto);

    if (
        texto.includes("inactiv") ||
        texto.includes("rechaz") ||
        texto.includes("caduc") ||
        texto.includes("vencid") ||
        texto.includes("bloque")
    ) {
        return "etiqueta-estado-caducado";
    }
    if (
        texto.includes("pend") ||
        texto.includes("vence") ||
        texto.includes("por vencer")
    ) {
        return "etiqueta-estado-pendiente";
    }
    return "etiqueta-estado-activo";
}

function crearCeldaAcciones(cliente) {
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

    celda.dataset.idCliente = cliente.id ?? "";
    return celda;
}

function renderizarTablaClientes(clientes) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(clientes)) return;

    cuerpoTabla.innerHTML = "";

    if (clientes.length === 0) {
        cuerpoTabla.innerHTML = `
            <tr class="filas-datos">
                <td class="celda-datos" colspan="5" style="text-align: center;">
                    No se encontraron clientes con los filtros seleccionados.
                </td>
            </tr>
        `;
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
            const claseEstado = obtenerClaseEstadoCliente(estado);

            fila.innerHTML = `
                <td class="celda-datos">${nombreCompleto}</td>
                <td class="celda-datos">${dni}</td>
                <td class="celda-datos">${obraSocial}</td>
                <td class="celda-datos">
                    <span class="etiqueta-estado-tabla ${claseEstado}">${estado}</span>
                </td>
            `;

            fila.appendChild(crearCeldaAcciones(cliente));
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

    const porObra = filtrarPorCombo(clientesCargados, obraSeleccionada, (c) => c.obraSocial?.nombre);
    const porEstado = filtrarPorCombo(porObra, estadoSeleccionado, (c) => c.datosTraslado?.estadoTraslado || c.datosTraslado?.estado);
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
            actualizarComboClientes();
            actualizarTablaClientes();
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
        "todos"
    );
}

async function actualizarCombosObrasSociales() {
    const obras = await cargarObrasSociales();
    const obtenerNombre = (os) => os.datosGenerales?.nombre || os.nombre;

    rellenarCombos(".js-combo-obras-sociales", obras, obtenerNombre, "Todas las obras sociales", "todos"); //Los carga a todos que tengan la misma clase
    rellenarCombos("#obraSocialCliente", obras, obtenerNombre, "Seleccionar obra social", "");
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionClientes();
    inicializarAccionesClientes();
    inicializarBuscadorYFiltrosClientes();

    clientesCargados = await cargarDatosClientes();
    actualizarComboClientes();
    await actualizarCombosObrasSociales();
    actualizarTablaClientes();
});
