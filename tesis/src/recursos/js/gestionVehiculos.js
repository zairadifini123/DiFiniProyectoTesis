//------IMPORTACIONES--------
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_VEHICULOS } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";

//------------VARIABLES-----------------------
const seccionesVehiculos = ["ver-vehiculos", "agregar-vehiculo"];
const CLAVE_VEHICULOS = "vehiculos";
let vehiculosCargados = [];

function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

//------------NAVEGACIÓN----------------------
function inicializarNavegacionVehiculos() {
    alternarSecciones("ver-vehiculos", seccionesVehiculos);

    const botonAgregar = document.getElementById("btn-agregar-vehiculo");
    const vinculoVolver = document.querySelector('#agregar-vehiculo [data-seccion="ver-vehiculos"]');

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-vehiculo", seccionesVehiculos);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-vehiculos", seccionesVehiculos);
        });
    }
}

//------------CARGA DE DATOS------------------
async function cargarDatosVehiculos() {
    await cargarInicialJson(CLAVE_VEHICULOS, URL_VEHICULOS, "vehiculos");
    const vehiculos = await sincronizarJsonConStorage(CLAVE_VEHICULOS, URL_VEHICULOS, "vehiculos");
    return Array.isArray(vehiculos) ? vehiculos : [];
}

//------------RENDERIZADO TABLA---------------
function obtenerClaseEstadoVehiculo(estadoTexto) {
    const texto = normalizarTexto(estadoTexto);

    if (
        texto.includes("inactiv") ||
        texto.includes("baja") ||
        texto.includes("caduc") ||
        texto.includes("vencid") ||
        texto.includes("bloque") ||
        texto.includes("rechaz")
    ) {
        return "etiqueta-estado-caducado";
    }
    if (
        texto.includes("pend") ||
        texto.includes("vence") ||
        texto.includes("por vencer") ||
        texto.includes("taller") ||
        texto.includes("manten") ||
        texto.includes("revis")
    ) {
        return "etiqueta-estado-pendiente";
    }
    return "etiqueta-estado-activo";
}

function crearCeldaAcciones(vehiculo) {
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

    celda.dataset.idVehiculo = vehiculo.id ?? "";
    return celda;
}

function renderizarTablaVehiculos(vehiculos) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(vehiculos)) return;

    cuerpoTabla.innerHTML = "";

    if (vehiculos.length === 0) {
        cuerpoTabla.innerHTML = `
            <tr class="filas-datos">
                <td class="celda-datos" colspan="8" style="text-align: center;">
                    No se encontraron vehículos con los filtros seleccionados.
                </td>
            </tr>
        `;
    } else {
        for (let i = 0; i < vehiculos.length; i++) {
            const vehiculo = vehiculos[i] || {};
            const datosGenerales = vehiculo.datosGenerales || {};
            const documentacion = vehiculo.documentacion || {};
            const itv = documentacion.itv || {};
            const seguro = documentacion.seguro || {};

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = vehiculo.id ?? "";

            const patente = datosGenerales.patente || "";
            const marcaModelo = datosGenerales.marcaModelo || "";
            const kilometraje = datosGenerales.kilometrajeActual ?? "";
            const titularidad = datosGenerales.titularidad || "";

            const estadoItv = itv.estado || "Sin dato";
            const claseItv = obtenerClaseEstadoVehiculo(estadoItv);

            const estadoSeguro = seguro.estado || "Sin dato";
            const claseSeguro = obtenerClaseEstadoVehiculo(estadoSeguro);

            const estadoUnidad = datosGenerales.estadoUnidad || "";

            fila.innerHTML = `
                <td class="celda-datos">${patente}</td>
                <td class="celda-datos">${marcaModelo}</td>
                <td class="celda-datos">${kilometraje}</td>
                <td class="celda-datos">${titularidad}</td>
                <td class="celda-datos"><span class="etiqueta-estado-tabla ${claseItv}">${estadoItv}</span></td>
                <td class="celda-datos"><span class="etiqueta-estado-tabla ${claseSeguro}">${estadoSeguro}</span></td>
                <td class="celda-datos">${estadoUnidad}</td>
            `;

            fila.appendChild(crearCeldaAcciones(vehiculo));
            cuerpoTabla.appendChild(fila);
        }
    }

    if (etiquetaCantidad) {
        etiquetaCantidad.textContent = `Mostrando ${vehiculos.length} de ${vehiculosCargados.length} vehículos`;
    }
}

//------------BUSCADOR Y FILTROS--------------
function obtenerCamposVehiculo(vehiculo) {
    const datos = vehiculo.datosGenerales || {};
    return [datos.patente, datos.marcaModelo, datos.titularidad, datos.estadoUnidad];
}

function evaluarFiltroVehiculo(vehiculo, valorFiltro) {
    const itv = normalizarTexto(vehiculo.documentacion?.itv?.estado);
    const seguro = normalizarTexto(vehiculo.documentacion?.seguro?.estado);

    if (valorFiltro === "habilitados") {
        return itv.includes("vigente") && seguro.includes("vigente");
    }
    if (valorFiltro === "doc por vencer" || valorFiltro === "doc. por vencer") {
        return itv.includes("por vencer") || seguro.includes("por vencer") || itv.includes("vence") || seguro.includes("vence");
    }
    if (valorFiltro === "bloqueados/vencidos" || valorFiltro === "bloqueados vencidos") {
        return itv.includes("vencid") || itv.includes("caduc") || seguro.includes("vencid") || seguro.includes("caduc");
    }
    return true;
}

function actualizarTablaVehiculos() {
    const input = document.getElementById("buscador");
    const texto = input ? input.value : "";

    const porFiltro = filtrarPorRadio(vehiculosCargados, "filtro-vehiculos", evaluarFiltroVehiculo);
    const visibles = buscarPorTexto(porFiltro, texto, obtenerCamposVehiculo);

    renderizarTablaVehiculos(visibles);
}

function inicializarBuscadorYFiltrosVehiculos() {
    const formulario = document.querySelector(".formulario-buscador");
    const input = document.getElementById("buscador");
    const radios = document.querySelectorAll('input[name="filtro-vehiculos"]');

    if (formulario) {
        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
        });
    }
    if (input) {
        input.addEventListener("input", actualizarTablaVehiculos);
    }
    for (let i = 0; i < radios.length; i++) {
        radios[i].addEventListener("change", actualizarTablaVehiculos);
    }
}

//------------ACCIONES------------------------
function verVehiculo(vehiculo) {
    console.log("Ver vehículo:", vehiculo);
}

function editarVehiculo(vehiculo) {
    console.log("Editar vehículo:", vehiculo);
}

function inicializarAccionesVehiculos() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_VEHICULOS,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                vehiculosCargados = listaActualizada;
            } else {
                const guardados = JSON.parse(localStorage.getItem(CLAVE_VEHICULOS) || "[]");
                vehiculosCargados = Array.isArray(guardados) ? guardados : (guardados.vehiculos || []);
            }
            actualizarCombosVehiculos();
            actualizarTablaVehiculos();
        },
        alVer: verVehiculo,
        alEditar: editarVehiculo
    });
}

//------------CARGAR COMBOS-------------------
function actualizarCombosVehiculos() {
    rellenarCombos(
        "#vehiculos-documentacion, .js-combo-vehiculos",
        vehiculosCargados,
        (v) => v.datosGenerales?.marcaModelo,
        "Todos los vehículos",
        "todos"
    );

    rellenarCombos(
        "#patentes-documentacion, .js-combo-patentes",
        vehiculosCargados,
        (v) => v.datosGenerales?.patente,
        "Todas las patentes",
        "todos"
    );
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionVehiculos();
    inicializarAccionesVehiculos();
    inicializarBuscadorYFiltrosVehiculos();

    vehiculosCargados = await cargarDatosVehiculos();
    actualizarCombosVehiculos();
    actualizarTablaVehiculos();
});
