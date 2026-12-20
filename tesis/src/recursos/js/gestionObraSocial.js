//------IMPORTACIONES--------
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_OBRAS_SOCIALES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";

//------------VARIABLES-----------------------
const seccionesObrasSociales = ["ver-obras-sociales", "agregar-obra-social"];
const CLAVE_OBRAS_SOCIALES = "obrasSociales";
let obrasSocialesCargadas = [];
let documentacionObrasSociales = [];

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
function renderizarTablaObrasSociales(obrasSociales) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(obrasSociales)) return;

    cuerpoTabla.innerHTML = "";

    if (obrasSociales.length === 0) {
        renderizarFilaVaciaTabla(cuerpoTabla, 4, "No se encontraron obras sociales con los filtros seleccionados.");
    } else {
        for (let i = 0; i < obrasSociales.length; i++) {
            const obraSocial = obrasSociales[i] || {};
            const datosGenerales = obraSocial.datosGenerales || {};

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = obraSocial.id ?? "";

            const nombre = datosGenerales.nombre || obraSocial.nombre || "";
            const estadoPago = datosGenerales.estadoPago || obraSocial.estadoPago || "";
            const modalidad = datosGenerales.modalidad || obraSocial.modalidad || "";

            fila.innerHTML = `
                <td class="celda-datos">${nombre}</td>
                <td class="celda-datos">${renderizarEtiquetaEstado(estadoPago)}</td>
                <td class="celda-datos">${modalidad}</td>
            `;

            fila.appendChild(crearCeldaAccionesComun(obraSocial.id, "idObraSocial"));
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

//------------ALERTAS DE ESTADO---------------
function construirAlertasObrasSociales(obrasSociales) {
    const alertas = [];

    for (const os of Array.isArray(obrasSociales) ? obrasSociales : []) {
        const datosGenerales = os?.datosGenerales || {};
        const req = os?.documentacionRequerida || {};
        const nombreOS = datosGenerales.nombre || os?.nombre || "Sin nombre";
        const estadoPagoRaw = datosGenerales.estadoPago || os?.estadoPago || "";
        const estadoPago = normalizarTexto(estadoPagoRaw);
        const estadoActividad = normalizarTexto(datosGenerales.estadoActividad || os?.estadoActividad || "");

        if (estadoActividad.includes("inactiv") || estadoActividad.includes("baja")) {
            alertas.push({
                tipo: "caducado",
                mensaje: `Bloqueo: La obra social ${nombreOS} se encuentra inactiva.`
            });
        }

        if (estadoPago === "no pagado" || estadoPago.includes("rechaz") || estadoPago.includes("vencid")) {
            alertas.push({
                tipo: "caducado",
                mensaje: `Atención: ${nombreOS} figura como "${estadoPagoRaw}".`
            });
        } else if (estadoPago.includes("pend") || estadoPago.includes("demor") || estadoPago.includes("revision")) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Aviso: ${nombreOS} tiene pagos en estado "${estadoPagoRaw}".`
            });
        }

        if (req.existeDocumentacion) {
            const docs = Array.isArray(req.documentos) ? req.documentos : [];
            const tieneDocs = docs.some((d) => Boolean(d?.archivo));
            const tienePresupuesto = Boolean(req.planillaPresupuesto?.archivo);
            const tieneAsistencia = Boolean(req.planillaAsistencia?.archivo);

            if (!tieneDocs && !tienePresupuesto && !tieneAsistencia) {
                alertas.push({
                    tipo: "pendiente",
                    mensaje: `Atención: ${nombreOS} requiere documentación pero no tiene archivos cargados.`
                });
            }
        }
    }

    return alertas;
}


function actualizarAlertasObrasSociales() {
    renderizarAlertasEstado("alertas-estado", construirAlertasObrasSociales(obrasSocialesCargadas));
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
            documentacionObrasSociales = construirDocumentacionObrasSociales(obrasSocialesCargadas);
            actualizarComboObrasSociales();
            actualizarTablaObrasSociales();
            actualizarDocumentacionObrasSociales();
            actualizarAlertasObrasSociales();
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

//------------DOCUMENTACIÓN GUARDADA-----------
function construirDocumentacionObrasSociales(obrasSociales) {
    const items = [];
    for (const os of Array.isArray(obrasSociales) ? obrasSociales : []) {
        const nombreOS = os?.datosGenerales?.nombre || os?.nombre || "";
        const req = os?.documentacionRequerida;
        if (!req || !req.existeDocumentacion) continue;

        for (const doc of Array.isArray(req.documentos) ? req.documentos : []) {
            if (!doc?.archivo) continue;
            items.push({ obraSocialId: String(os.id ?? ""), obraSocial: nombreOS, nombre: doc.nombre || "Documento", archivo: doc.archivo });
        }
        if (req.planillaPresupuesto?.archivo) {
            items.push({ obraSocialId: String(os.id ?? ""), obraSocial: nombreOS, nombre: req.planillaPresupuesto.nombreDocumentacion || "Planilla de presupuesto", archivo: req.planillaPresupuesto.archivo });
        }
        if (req.planillaAsistencia?.archivo) {
            items.push({ obraSocialId: String(os.id ?? ""), obraSocial: nombreOS, nombre: req.planillaAsistencia.nombreDocumentacion || "Planilla de asistencia", archivo: req.planillaAsistencia.archivo });
        }
    }
    return items;
}

function actualizarDocumentacionObrasSociales() {
    const seleccionada = document.getElementById("obras-sociales")?.value || "todos";
    const filtrados = esOpcionTodos(seleccionada)
        ? documentacionObrasSociales
        : filtrarPorCombo(documentacionObrasSociales, seleccionada, (item) => item.obraSocial);
    renderizarListaDocumentacion(
        "documentacion-guardada",
        filtrados,
        (item) => `${item.obraSocial} - ${item.nombre}`
    );
}

function inicializarFiltrosDocumentacionObrasSociales() {
    document.getElementById("obras-sociales")?.addEventListener("change", actualizarDocumentacionObrasSociales);
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionObrasSociales();
    inicializarAccionesObrasSociales();
    inicializarBuscadorYFiltrosObrasSociales();
    inicializarFiltrosDocumentacionObrasSociales();

    obrasSocialesCargadas = await cargarDatosObrasSociales();
    documentacionObrasSociales = construirDocumentacionObrasSociales(obrasSocialesCargadas);

    actualizarComboObrasSociales();
    actualizarTablaObrasSociales();
    actualizarDocumentacionObrasSociales();
    actualizarAlertasObrasSociales();
});
