//====================IMPORTACIONES==============================
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage, guardarEnStorage, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_OBRAS_SOCIALES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";

//======================VARIABLES=====================================
const seccionesObrasSociales = ["ver-obras-sociales", "agregar-obra-social"];
const CLAVE_OBRAS_SOCIALES = "obrasSociales";
let obrasSocialesCargadas = [];
let documentacionObrasSociales = [];
let idObraSocialEnEdicion = null;

//=============================NAVEGACION====================================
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

//====================================CARGA DE DATOS============================
async function cargarDatosObrasSociales() {
    await cargarInicialJson(CLAVE_OBRAS_SOCIALES, URL_OBRAS_SOCIALES, "obrasSociales");
    const obrasSociales = await sincronizarJsonConStorage(
        CLAVE_OBRAS_SOCIALES,
        URL_OBRAS_SOCIALES,
        "obrasSociales"
    );
    return Array.isArray(obrasSociales) ? obrasSociales : [];
}

//=========================================BUSCADOR========================================

//Sirve como función puente para el buscador de texto, extrae los datos principales de un objeto de obra social en un arreglo simple,
function obtenerCamposObraSocial(obraSocial) {
    const datosGenerales = obraSocial.datosGenerales || {};
    return [
        datosGenerales.nombre || obraSocial.nombre,
        datosGenerales.estadoPago || obraSocial.estadoPago,
        datosGenerales.modalidad || obraSocial.modalidad
    ];
}


//============================FILTROS========================================

//Verifica si el estado de pago de una obra social coincide con el filtro de botón de radio seleccionado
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

//Combina el filtro por radio y la búsqueda por texto sobre las obras sociales cargadas y redibuja la tabla con las que coinciden.
function actualizarTablaObrasSociales() {
    const input = document.getElementById("buscador");
    const texto = input ? input.value : "";

    const porFiltro = filtrarPorRadio(obrasSocialesCargadas, "filtro-obra-social", evaluarFiltroObraSocial);
    const visibles = buscarPorTexto(porFiltro, texto, obtenerCamposObraSocial);

    renderizarTablaObrasSociales(visibles);
}

//Activa los eventos del buscador y los filtros de radio para actualizar la tabla en tiempo reaL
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

//==================================ZONA DE LA TABLA========================================
//Dibuja las filas de obras sociales con sus estados y acciones en la tabla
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

    //Actualiza la etiqueta de contador 
    if (etiquetaCantidad) {
        etiquetaCantidad.textContent = `Mostrando ${obrasSociales.length} de ${obrasSocialesCargadas.length} obras sociales`;
    }
}

//========================ACCIONES DE LA TABLA======================================000

// Centraliza los elementos del formulario para no repetir getElementById
function obtenerElementosFormularioObraSocial() {
    const seccionFormulario = document.getElementById("agregar-obra-social");
    return {
        formulario: seccionFormulario?.querySelector("form"),
        tituloSeccion: seccionFormulario?.querySelector(".titulo-principal"),
        campoNombre: document.getElementById("nombre-obra-social"),
        selectEstadoPago: document.getElementById("estado-pago"),
        selectModalidad: document.getElementById("modalidad-obra-social"),
        selectEstadoActividad: document.getElementById("estado-actividad"),
        checkRequiereDoc: document.getElementById("requiere-documentacion"),
        botonGuardar: seccionFormulario?.querySelector('button[type="submit"]'),
        botonCancelar: document.getElementById("boton-cancelar"),
    };
}

// VER MÁS: Muestra el detalle completo de la obra social (datos, canal y documentación)
function verObraSocial(obraSocial) {
    if (!obraSocial) return;

    const datos = obraSocial.datosGenerales || {};
    const canal = obraSocial.canalPresentacion || {};
    const req = obraSocial.documentacionRequerida || {};

    const lineas = [
        "--- DATOS GENERALES ---",
        `Nombre: ${datos.nombre || obraSocial.nombre || "-"}`,
        `Estado de pago: ${datos.estadoPago || obraSocial.estadoPago || "-"}`,
        `Modalidad: ${datos.modalidad || obraSocial.modalidad || "-"}`,
        `Estado de actividad: ${datos.estadoActividad || obraSocial.estadoActividad || "Activo"}`,
        "",
        "--- CANAL DE PRESENTACIÓN ---",
        `Tipo de canal: ${canal.tipo || "-"}`,
    ];

    if (canal.nombreReferencia) {
        lineas.push(`Referencia: ${canal.nombreReferencia}`);
    }
    lineas.push(`Contacto / Enlace: ${canal.enlaceDirecto || "-"}`);

    lineas.push("", "--- DOCUMENTACIÓN REQUERIDA ---");
    if (!req.existeDocumentacion) {
        lineas.push("No requiere documentación.");
    } else {
        const docs = Array.isArray(req.documentos) ? req.documentos : [];
        if (docs.length > 0) {
            const listaNombres = docs.map((d) => `${d.nombre} (${d.archivo || "sin archivo"})`).join(", ");
            lineas.push(`Documentos: ${listaNombres}`);
        } else {
            lineas.push("Documentos: Ninguno");
        }

        if (req.planillaPresupuesto) {
            lineas.push(`Planilla presupuesto: ${req.planillaPresupuesto.nombreDocumentacion} (${req.planillaPresupuesto.tipoFicha})`);
        }
        if (req.planillaAsistencia) {
            lineas.push(`Planilla asistencia: ${req.planillaAsistencia.nombreDocumentacion} (${req.planillaAsistencia.tipoFicha})`);
        }
    }

    alert(`DETALLE DE LA OBRA SOCIAL\n\n${lineas.join("\n")}`);
}

// EDITAR
function editarObraSocial(obraSocial) {
    console.log("Editar obra social:", obraSocial);
}

// ELIMINAR: Muestra advertencia y saca la obra social
function eliminarObraSocial(obraSocial, idRegistro) {
    if (!obraSocial) return;

    const nombre = obraSocial.datosGenerales?.nombre || obraSocial.nombre || "esta obra social";
    const confirmado = confirm(
        `¿Estás seguro de que deseás eliminar la obra social "${nombre}"?\nEsta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    obrasSocialesCargadas = obrasSocialesCargadas.filter((os) => String(os.id) !== String(idRegistro));
    guardarEnStorage(CLAVE_OBRAS_SOCIALES, obrasSocialesCargadas);
    refrescarVistasObrasSociales();
}

// Conecta el menú desplegable (⋮) de la tabla de obras sociales
function inicializarAccionesObrasSociales() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_OBRAS_SOCIALES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                obrasSocialesCargadas = listaActualizada;
            } else {
                const guardados = leerGuardado(CLAVE_OBRAS_SOCIALES) || [];
                obrasSocialesCargadas = Array.isArray(guardados) ? guardados : (guardados.obrasSociales || []);
            }
            refrescarVistasObrasSociales();
        },
        alVer: verObraSocial,
        alEditar: editarObraSocial,
        alEliminar: eliminarObraSocial
    });
}

//==========================ALERTAS Y NOTIFICACIONES==========================================

//Genera las alertas segun el problema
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

//=============================ZONA DE DOCUMENTACION GUARDADA==============================0

//Carga los combos de filtro
function actualizarComboObrasSociales() {
    rellenarCombos(
        "#obras-sociales, .js-combo-obras-sociales",
        obrasSocialesCargadas,
        (os) => os.datosGenerales?.nombre || os.nombre,
        "Todas las obras sociales",
        "todos"
    );
}

// Asegura que los archivos del JSON apunten correctamente a la carpeta de enlaces
function normalizarRutaArchivoOS(archivo) {
    if (!archivo) return "#";
    if (archivo.startsWith("./") || archivo.startsWith("../") || archivo.startsWith("http")) {
        return archivo;
    }
    return `./recursos/enlaces/${archivo}`;
}

//Obtiene los documentos
function extraerArchivosDeObraSocial(obraSocial) {
    const req = obraSocial?.documentacionRequerida;
    if (!req || !req.existeDocumentacion) return [];

    const nombreOS = obraSocial.datosGenerales?.nombre || obraSocial.nombre || "";
    const todosLosValores = Object.values(req).flat();

    return todosLosValores
        .filter((item) => item && typeof item === "object" && item.archivo)
        .map((doc) => ({
            obraSocialId: String(obraSocial.id ?? ""),
            obraSocial: nombreOS,
            nombre: doc.nombreDocumentacion || doc.nombre || "Documento",
            archivo: normalizarRutaArchivoOS(doc.archivo),
        }));
}

function construirDocumentacionObrasSociales(obrasSociales) {
    if (!Array.isArray(obrasSociales)) return [];
    return obrasSociales.flatMap(extraerArchivosDeObraSocial);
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

// Actualiza tabla, combos, documentación y alertas tras un cambio
function refrescarVistasObrasSociales() {
    documentacionObrasSociales = construirDocumentacionObrasSociales(obrasSocialesCargadas);
    actualizarComboObrasSociales();
    actualizarTablaObrasSociales();
    actualizarDocumentacionObrasSociales();
    actualizarAlertasObrasSociales();
}
//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionObrasSociales();
    inicializarAccionesObrasSociales();
    inicializarBuscadorYFiltrosObrasSociales();
    inicializarFiltrosDocumentacionObrasSociales();

    obrasSocialesCargadas = await cargarDatosObrasSociales();
    refrescarVistasObrasSociales();
});
