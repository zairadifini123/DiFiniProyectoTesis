//====================IMPORTACIONES==============================
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConAlmacenamiento, guardarEnAlmacenamiento, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_OBRAS_SOCIALES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";
import {
    inicializarFormularioObraSocial,
    cargarObraSocialEnFormulario,
    limpiarFormularioObraSocial,
    limpiarSiEraObraSocialEnEdicion,
} from "./modulos/formularioObrasSociales.js";

//======================VARIABLES=====================================
const seccionesObrasSociales = ["ver-obras-sociales", "agregar-obra-social"];
const CLAVE_OBRAS_SOCIALES = "obrasSociales";
let obrasSocialesCargadas = [];
let documentacionObrasSociales = [];

//=============================NAVEGACION====================================
function inicializarNavegacionObrasSociales() {
    alternarSecciones("ver-obras-sociales", seccionesObrasSociales);

    const botonAgregar = document.getElementById("btn-agregar-obra-social");
    const vinculoVolver = document.querySelector('#agregar-obra-social [data-seccion="ver-obras-sociales"]');
    const botonCancelar = document.getElementById("boton-cancelar");

    if (botonAgregar) {
        botonAgregar.addEventListener("click", function () {
            limpiarFormularioObraSocial();
            let destino = "agregar-obra-social";
            if (botonAgregar.dataset && botonAgregar.dataset.seccion) {
                destino = botonAgregar.dataset.seccion;
            }
            alternarSecciones(destino, seccionesObrasSociales);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", function (evento) {
            evento.preventDefault();
            let destino = "ver-obras-sociales";
            if (vinculoVolver.dataset && vinculoVolver.dataset.seccion) {
                destino = vinculoVolver.dataset.seccion;
            }
            alternarSecciones(destino, seccionesObrasSociales);
        });
    }

    if (botonCancelar) {
        botonCancelar.addEventListener("click", function () {
            alternarSecciones("ver-obras-sociales", seccionesObrasSociales);
        });
    }
}

//====================================CARGA DE DATOS============================
function extraerListaObrasSociales(datos) {
    const lista = [];
    let origen = [];
    if (Array.isArray(datos)) {
        origen = datos;
    } else if (datos && Array.isArray(datos.obrasSociales)) {
        origen = datos.obrasSociales;
    }

    for (let i = 0; i < origen.length; i++) {
        const item = origen[i];
        if (item && typeof item === "object") {
            lista.push(item);
        }
    }
    return lista;
}

async function cargarDatosObrasSociales() {
    await cargarInicialJson(CLAVE_OBRAS_SOCIALES, URL_OBRAS_SOCIALES, "obrasSociales");
    const obrasSociales = await sincronizarJsonConAlmacenamiento(
        CLAVE_OBRAS_SOCIALES,
        URL_OBRAS_SOCIALES,
        "obrasSociales"
    );
    const lista = extraerListaObrasSociales(obrasSociales);
    if (lista.length > 0) return lista;
    return extraerListaObrasSociales(leerGuardado(CLAVE_OBRAS_SOCIALES));
}

function notificarCambioObrasSociales(listaActualizada) {
    window.dispatchEvent(
        new CustomEvent("almas:documentacion-obra-social-actualizada", {
            detail: { obrasSociales: listaActualizada },
        })
    );
}

//=========================================BUSCADOR========================================
function obtenerCamposObraSocial(obraSocial) {
    const datosGenerales = obraSocial.datosGenerales || {};
    return [
        datosGenerales.nombre || obraSocial.nombre,
        datosGenerales.estadoPago || obraSocial.estadoPago,
        datosGenerales.modalidad || obraSocial.modalidad
    ];
}

//============================FILTROS========================================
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
        return (
            estadoPago === "no pagado" ||
            estadoPago.indexOf("demor") !== -1 ||
            estadoPago.indexOf("vencid") !== -1
        );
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
        formulario.addEventListener("submit", function (evento) {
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
            let idTexto = "";
            if (obraSocial.id !== undefined && obraSocial.id !== null) {
                idTexto = String(obraSocial.id);
            }
            fila.dataset.id = idTexto;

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
        etiquetaCantidad.textContent = "Mostrando " + obrasSociales.length + " de " + obrasSocialesCargadas.length + " obras sociales";
    }
}

//========================ACCIONES DE LA TABLA======================================
function verObraSocial(obraSocial) {
    if (!obraSocial) return;

    const datos = obraSocial.datosGenerales || {};
    const canal = obraSocial.canalPresentacion || {};
    const req = obraSocial.documentacionRequerida || {};

    const lineas = [
        "--- DATOS GENERALES ---",
        "Nombre: " + (datos.nombre || obraSocial.nombre || "-"),
        "Estado de pago: " + (datos.estadoPago || obraSocial.estadoPago || "-"),
        "Modalidad: " + (datos.modalidad || obraSocial.modalidad || "-"),
        "Estado de actividad: " + (datos.estadoActividad || obraSocial.estadoActividad || "Activo"),
        "",
        "--- CANAL DE PRESENTACIÓN ---",
        "Tipo de canal: " + (canal.tipo || "-"),
    ];

    if (canal.nombreReferencia) {
        lineas.push("Referencia: " + canal.nombreReferencia);
    }
    const enlaceTexto = canal.enlace || canal.enlaceDirecto || canal.correoElectronico || "-";
    lineas.push("Contacto / Enlace: " + enlaceTexto);

    lineas.push("", "--- DOCUMENTACIÓN REQUERIDA ---");
    if (!req.existeDocumentacion) {
        lineas.push("No requiere documentación.");
    } else {
        const docs = Array.isArray(req.documentos) ? req.documentos : [];
        if (docs.length > 0) {
            const partesDocs = [];
            for (let i = 0; i < docs.length; i++) {
                const d = docs[i] || {};
                const nombreDoc = d.nombre || d.nombreDocumentacion || "Documento";
                const archivoDoc = d.archivo || "sin archivo";
                partesDocs.push(nombreDoc + " (" + archivoDoc + ")");
            }
            lineas.push("Documentos: " + partesDocs.join(", "));
        } else {
            lineas.push("Documentos: Ninguno");
        }

        if (req.planillaPresupuesto) {
            lineas.push("Planilla presupuesto: " + req.planillaPresupuesto.nombreDocumentacion + " (" + req.planillaPresupuesto.tipoFicha + ")");
        }
        if (req.planillaAsistencia) {
            lineas.push("Planilla asistencia: " + req.planillaAsistencia.nombreDocumentacion + " (" + req.planillaAsistencia.tipoFicha + ")");
        }
    }

    alert("DETALLE DE LA OBRA SOCIAL\n\n" + lineas.join("\n"));
}

function editarObraSocial(obraSocial) {
    if (!obraSocial) return;
    cargarObraSocialEnFormulario(obraSocial);
    alternarSecciones("agregar-obra-social", seccionesObrasSociales);
}

function eliminarObraSocial(obraSocial, idRegistro) {
    let idObjetivo = obraSocial ? obraSocial.id : null;
    if (idRegistro !== undefined && idRegistro !== null && idRegistro !== "") {
        idObjetivo = idRegistro;
    }
    if (idObjetivo === undefined || idObjetivo === null || idObjetivo === "") return;

    let objetivo = obraSocial;
    if (!objetivo) {
        for (let i = 0; i < obrasSocialesCargadas.length; i++) {
            if (String(obrasSocialesCargadas[i].id) === String(idObjetivo)) {
                objetivo = obrasSocialesCargadas[i];
                break;
            }
        }
    }

    const datosGenerales = (objetivo && objetivo.datosGenerales) || {};
    const nombre = datosGenerales.nombre || (objetivo && objetivo.nombre) || "esta obra social";
    const confirmado = confirm(
        '¿Estás seguro de que deseás eliminar la obra social "' + nombre + '"?\nEsta acción no se puede deshacer.'
    );

    if (!confirmado) return;

    limpiarSiEraObraSocialEnEdicion(idObjetivo);

    const nuevaLista = [];
    for (let i = 0; i < obrasSocialesCargadas.length; i++) {
        const os = obrasSocialesCargadas[i];
        if (os && String(os.id) !== String(idObjetivo)) {
            nuevaLista.push(os);
        }
    }

    obrasSocialesCargadas = nuevaLista;
    guardarEnAlmacenamiento(CLAVE_OBRAS_SOCIALES, obrasSocialesCargadas);
    refrescarVistasObrasSociales();
    notificarCambioObrasSociales(obrasSocialesCargadas);
}

function inicializarAccionesObrasSociales() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_OBRAS_SOCIALES,
        dibujarTabla: function (listaActualizada) {
            if (Array.isArray(listaActualizada)) {
                obrasSocialesCargadas = extraerListaObrasSociales(listaActualizada);
            } else {
                obrasSocialesCargadas = extraerListaObrasSociales(leerGuardado(CLAVE_OBRAS_SOCIALES));
            }
            refrescarVistasObrasSociales();
            notificarCambioObrasSociales(obrasSocialesCargadas);
        },
        alVer: verObraSocial,
        alEditar: editarObraSocial,
        alEliminar: eliminarObraSocial
    });
}

//==========================ALERTAS Y NOTIFICACIONES==========================================
function construirAlertasObrasSociales(obrasSociales) {
    const alertas = [];
    const lista = Array.isArray(obrasSociales) ? obrasSociales : [];

    for (let i = 0; i < lista.length; i++) {
        const os = lista[i];
        if (!os) continue;
        const datosGenerales = os.datosGenerales || {};
        const req = os.documentacionRequerida || {};
        const planillaPresupuesto = req.planillaPresupuesto || {};
        const planillaAsistencia = req.planillaAsistencia || {};
        const nombreOS = datosGenerales.nombre || os.nombre || "Sin nombre";
        const estadoPagoRaw = datosGenerales.estadoPago || os.estadoPago || "";
        const estadoPago = normalizarTexto(estadoPagoRaw);
        const estadoActividad = normalizarTexto(datosGenerales.estadoActividad || os.estadoActividad || "");

        if (estadoActividad.indexOf("inactiv") !== -1 || estadoActividad.indexOf("baja") !== -1) {
            alertas.push({
                tipo: "caducado",
                mensaje: "Bloqueo: La obra social " + nombreOS + " se encuentra inactiva."
            });
        }

        if (
            estadoPago === "no pagado" ||
            estadoPago.indexOf("rechaz") !== -1 ||
            estadoPago.indexOf("vencid") !== -1
        ) {
            alertas.push({
                tipo: "caducado",
                mensaje: 'Atención: ' + nombreOS + ' figura como "' + estadoPagoRaw + '".'
            });
        } else if (
            estadoPago.indexOf("pend") !== -1 ||
            estadoPago.indexOf("demor") !== -1 ||
            estadoPago.indexOf("revision") !== -1
        ) {
            alertas.push({
                tipo: "pendiente",
                mensaje: 'Aviso: ' + nombreOS + ' tiene pagos en estado "' + estadoPagoRaw + '".'
            });
        }

        if (req.existeDocumentacion) {
            const docs = Array.isArray(req.documentos) ? req.documentos : [];
            let tieneDocs = false;
            for (let j = 0; j < docs.length; j++) {
                if (docs[j] && docs[j].archivo) {
                    tieneDocs = true;
                    break;
                }
            }
            const tienePresupuesto = Boolean(planillaPresupuesto.archivo);
            const tieneAsistencia = Boolean(planillaAsistencia.archivo);

            if (!tieneDocs && !tienePresupuesto && !tieneAsistencia) {
                alertas.push({
                    tipo: "pendiente",
                    mensaje: "Atención: " + nombreOS + " requiere documentación pero no tiene archivos cargados."
                });
            }
        }
    }

    return alertas;
}

function actualizarAlertasObrasSociales() {
    renderizarAlertasEstado("alertas-estado", construirAlertasObrasSociales(obrasSocialesCargadas));
}

//=============================ZONA DE DOCUMENTACION GUARDADA==============================
function actualizarComboObrasSociales() {
    rellenarCombos(
        "#obras-sociales, .js-combo-obras-sociales",
        obrasSocialesCargadas,
        function (os) {
            const datosGenerales = os.datosGenerales || {};
            return datosGenerales.nombre || os.nombre || "";
        },
        "Todas las obras sociales",
        "todos"
    );
}

function normalizarRutaArchivoOS(archivo) {
    if (!archivo) return "#";
    if (
        archivo.indexOf("./") === 0 ||
        archivo.indexOf("../") === 0 ||
        archivo.indexOf("http") === 0
    ) {
        return archivo;
    }
    return "./recursos/enlaces/" + archivo;
}

function extraerArchivosDeObraSocial(obraSocial) {
    const req = obraSocial && obraSocial.documentacionRequerida;
    if (!req || !req.existeDocumentacion) return [];

    const datosGenerales = obraSocial.datosGenerales || {};
    const nombreOS = datosGenerales.nombre || obraSocial.nombre || "";
    const resultado = [];
    let idTexto = "";
    if (obraSocial.id !== undefined && obraSocial.id !== null) {
        idTexto = String(obraSocial.id);
    }

    const docs = Array.isArray(req.documentos) ? req.documentos : [];
    for (let i = 0; i < docs.length; i++) {
        const doc = docs[i];
        if (doc && doc.archivo) {
            resultado.push({
                obraSocialId: idTexto,
                obraSocial: nombreOS,
                nombre: doc.nombreDocumentacion || doc.nombre || "Documento",
                archivo: normalizarRutaArchivoOS(doc.archivo),
            });
        }
    }

    const planillas = [req.planillaPresupuesto, req.planillaAsistencia];
    for (let i = 0; i < planillas.length; i++) {
        const planilla = planillas[i];
        if (planilla && planilla.archivo) {
            resultado.push({
                obraSocialId: idTexto,
                obraSocial: nombreOS,
                nombre: planilla.nombreDocumentacion || planilla.nombre || "Planilla",
                archivo: normalizarRutaArchivoOS(planilla.archivo),
            });
        }
    }

    return resultado;
}

function construirDocumentacionObrasSociales(obrasSociales) {
    const lista = [];
    if (!Array.isArray(obrasSociales)) return lista;

    for (let i = 0; i < obrasSociales.length; i++) {
        const archivos = extraerArchivosDeObraSocial(obrasSociales[i]);
        for (let j = 0; j < archivos.length; j++) {
            lista.push(archivos[j]);
        }
    }
    return lista;
}

function actualizarDocumentacionObrasSociales() {
    const comboObraSocial = document.getElementById("obras-sociales");
    const seleccionada = comboObraSocial ? comboObraSocial.value : "todos";
    let filtrados = documentacionObrasSociales;
    if (!esOpcionTodos(seleccionada)) {
        filtrados = filtrarPorCombo(documentacionObrasSociales, seleccionada, function (item) {
            return item.obraSocial;
        });
    }
    renderizarListaDocumentacion(
        "documentacion-guardada",
        filtrados,
        function (item) {
            return item.obraSocial + " - " + item.nombre;
        }
    );
}

function inicializarFiltrosDocumentacionObrasSociales() {
    const comboObraSocial = document.getElementById("obras-sociales");
    if (comboObraSocial) {
        comboObraSocial.addEventListener("change", actualizarDocumentacionObrasSociales);
    }
}

function refrescarVistasObrasSociales() {
    documentacionObrasSociales = construirDocumentacionObrasSociales(obrasSocialesCargadas);
    actualizarComboObrasSociales();
    actualizarTablaObrasSociales();
    actualizarDocumentacionObrasSociales();
    actualizarAlertasObrasSociales();
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async function () {
    inicializarNavegacionObrasSociales();
    inicializarAccionesObrasSociales();
    inicializarBuscadorYFiltrosObrasSociales();
    inicializarFiltrosDocumentacionObrasSociales();

    obrasSocialesCargadas = await cargarDatosObrasSociales();

    inicializarFormularioObraSocial({
        claveGuardado: CLAVE_OBRAS_SOCIALES,
        alGuardar: function (listaActualizada) {
            obrasSocialesCargadas = extraerListaObrasSociales(listaActualizada);
            guardarEnAlmacenamiento(CLAVE_OBRAS_SOCIALES, obrasSocialesCargadas);
            refrescarVistasObrasSociales();
            notificarCambioObrasSociales(obrasSocialesCargadas);
            alternarSecciones("ver-obras-sociales", seccionesObrasSociales);
        },
    });

    refrescarVistasObrasSociales();
});
