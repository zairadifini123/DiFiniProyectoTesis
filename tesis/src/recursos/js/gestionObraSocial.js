//------IMPORTACIONES--------
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_OBRAS_SOCIALES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";

//------------VARIABLES-----------------------
const seccionesObrasSociales = ["ver-obras-sociales", "agregar-obra-social"];
const CLAVE_OBRAS_SOCIALES = "obrasSociales";
let obrasSocialesCargadas = [];

function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

//------------NAVEGACIÓN----------------------
function inicializarNavegacionObrasSociales() {
    alternarSecciones("ver-obras-sociales", seccionesObrasSociales);

    const botonAgregar = document.getElementById("btn-agregar-obra-social");
    const vinculoVolver = document.querySelector('#agregar-obra-social [data-seccion="ver-obras-sociales"]');
    const botonCancelar = document.getElementById("boton-cancelar");

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-obra-social", seccionesObrasSociales);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-obras-sociales", seccionesObrasSociales);
        });
    }

    if (botonCancelar) {
        botonCancelar.addEventListener("click", () => {
            alternarSecciones("ver-obras-sociales", seccionesObrasSociales);
        });
    }
}

//------------CARGA DE DATOS------------------
async function cargarDatosObrasSociales() {
    await cargarInicialJson(CLAVE_OBRAS_SOCIALES, URL_OBRAS_SOCIALES, "obrasSociales");
    const obrasSociales = await sincronizarJsonConStorage(
        CLAVE_OBRAS_SOCIALES,
        URL_OBRAS_SOCIALES,
        "obrasSociales"
    );
    return Array.isArray(obrasSociales) ? obrasSociales : [];
}

//------------RENDERIZADO TABLA---------------
function obtenerClaseEstadoObraSocial(estadoTexto) {
    const texto = normalizarTexto(estadoTexto);

    if (
        texto.includes("inactiv") ||
        texto.includes("no pag") ||
        texto.includes("demor") ||
        texto.includes("rechaz") ||
        texto.includes("caduc") ||
        texto.includes("vencid") ||
        texto.includes("bloque") ||
        texto.includes("baja")
    ) {
        return "etiqueta-estado-caducado";
    }
    if (
        texto.includes("pend") ||
        texto.includes("vence") ||
        texto.includes("por vencer") ||
        texto.includes("revision")
    ) {
        return "etiqueta-estado-pendiente";
    }
    return "etiqueta-estado-activo";
}

function crearCeldaAcciones(obraSocial) {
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

    celda.dataset.idObraSocial = obraSocial.id ?? "";
    return celda;
}

function renderizarTablaObrasSociales(obrasSociales) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(obrasSociales)) return;

    cuerpoTabla.innerHTML = "";

    if (obrasSociales.length === 0) {
        cuerpoTabla.innerHTML = `
            <tr class="filas-datos">
                <td class="celda-datos" colspan="4" style="text-align: center;">
                    No se encontraron obras sociales con los filtros seleccionados.
                </td>
            </tr>
        `;
    } else {
        for (let i = 0; i < obrasSociales.length; i++) {
            const obraSocial = obrasSociales[i] || {};
            const datosGenerales = obraSocial.datosGenerales || {};

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = obraSocial.id ?? "";

            const nombre = datosGenerales.nombre || obraSocial.nombre || "";
            const estadoPago = datosGenerales.estadoPago || obraSocial.estadoPago || "";
            const clasePago = obtenerClaseEstadoObraSocial(estadoPago);
            const modalidad = datosGenerales.modalidad || obraSocial.modalidad || "";

            fila.innerHTML = `
                <td class="celda-datos">${nombre}</td>
                <td class="celda-datos">
                    <span class="etiqueta-estado-tabla ${clasePago}">${estadoPago}</span>
                </td>
                <td class="celda-datos">${modalidad}</td>
            `;

            fila.appendChild(crearCeldaAcciones(obraSocial));
            cuerpoTabla.appendChild(fila);
        }
    }

    if (etiquetaCantidad) {
        etiquetaCantidad.textContent = `Mostrando ${obrasSociales.length} de ${obrasSocialesCargadas.length} obras sociales`;
    }
}

//------------BUSCADOR Y FILTROS--------------
function obtenerCamposObraSocial(obraSocial) {
    const datosGenerales = obraSocial.datosGenerales || {};
    return [
        datosGenerales.nombre || obraSocial.nombre,
        datosGenerales.estadoPago || obraSocial.estadoPago,
        datosGenerales.modalidad || obraSocial.modalidad
    ];
}

function evaluarFiltroObraSocial(obraSocial, valorFiltro) {
    const datosGenerales = obraSocial.datosGenerales || {};
    const estadoPago = normalizarTexto(datosGenerales.estadoPago || obraSocial.estadoPago);

    if (valorFiltro === "pendientes-pago") {
        return estadoPago === "pendiente";
    }
    if (valorFiltro === "pagado") {
        return estadoPago === "pagado";
    }
    if (valorFiltro === "demoras-pago") {
        return estadoPago === "no pagado" || estadoPago.includes("demor") || estadoPago.includes("vencid");
    }

    return true;
}

function actualizarTablaObrasSociales() {
    const input = document.getElementById("buscador");
    const texto = input ? input.value : "";

    const porFiltro = filtrarPorRadio(obrasSocialesCargadas, "filtro-obra-social", evaluarFiltroObraSocial);
    const visibles = buscarPorTexto(porFiltro, texto, obtenerCamposObraSocial);

    renderizarTablaObrasSociales(visibles);
}

function inicializarBuscadorYFiltrosObrasSociales() {
    const formulario = document.querySelector(".formulario-buscador");
    const input = document.getElementById("buscador");
    const radios = document.querySelectorAll('input[name="filtro-obra-social"]');

    if (formulario) {
        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
        });
    }
    if (input) {
        input.addEventListener("input", actualizarTablaObrasSociales);
    }
    for (let i = 0; i < radios.length; i++) {
        radios[i].addEventListener("change", actualizarTablaObrasSociales);
    }
}

//------------ACCIONES------------------------
function verObraSocial(obraSocial) {
    console.log("Ver obra social:", obraSocial);
}

function editarObraSocial(obraSocial) {
    console.log("Editar obra social:", obraSocial);
}

function inicializarAccionesObrasSociales() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_OBRAS_SOCIALES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                obrasSocialesCargadas = listaActualizada;
            } else {
                const guardados = JSON.parse(localStorage.getItem(CLAVE_OBRAS_SOCIALES) || "[]");
                obrasSocialesCargadas = Array.isArray(guardados) ? guardados : (guardados.obrasSociales || []);
            }
            actualizarComboObrasSociales();
            actualizarTablaObrasSociales();
        },
        alVer: verObraSocial,
        alEditar: editarObraSocial
    });
}

//------------CARGAR COMBOS-------------------
function actualizarComboObrasSociales() {
    rellenarCombos(
        "#obras-sociales, .js-combo-obras-sociales",
        obrasSocialesCargadas,
        (os) => os.datosGenerales?.nombre || os.nombre,
        "Todas las obras sociales",
        "todos"
    );
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionObrasSociales();
    inicializarAccionesObrasSociales();
    inicializarBuscadorYFiltrosObrasSociales();

    obrasSocialesCargadas = await cargarDatosObrasSociales();
    actualizarComboObrasSociales();
    actualizarTablaObrasSociales();
});
