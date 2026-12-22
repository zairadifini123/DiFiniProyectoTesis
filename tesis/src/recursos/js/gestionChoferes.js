//====================IMPORTACIONES==============================
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage, guardarEnStorage, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_CHOFERES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { estaVencida, estadoDocumento, diasHastaVencimiento } from "./modulos/fechasVencimiento.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";

//======================VARIABLES=====================================
const seccionesChoferes = ["ver-choferes", "agregar-chofer"];
const CLAVE_CHOFERES = "choferes";
let choferesCargados = [];
let documentacionChoferes = [];

//=============================NAVEGACION====================================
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

//====================================CARGA DE DATOS============================
async function cargarDatosChoferes() {
    await cargarInicialJson(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    const choferes = await sincronizarJsonConStorage(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    return Array.isArray(choferes) ? choferes : [];
}

//=========================================BUSCADOR========================================
function obtenerCamposChofer(chofer) {
    const personal = chofer.datosPersonales || {};
    const operativos = chofer.datosOperativos || {};
    const doc = chofer.documentacion || {};
    return [
        `${chofer.nombre || personal.nombre || ""} ${chofer.apellido || personal.apellido || ""}`,
        chofer.dni || personal.dni,
        chofer.telefono || personal.telefono,
        chofer.vehiculo || operativos.vehiculo,
        estadoDocumento(doc.carnetConducir, chofer.estadoDocumentacion),
        estadoDocumento(doc.antecedentesPenales),
        chofer.estadoDocumentacion,
        chofer.estadoOperativo || operativos.estadoOperativo
    ];
}

//============================FILTROS========================================
function evaluarFiltroChofer(chofer, valorFiltro) {
    const filtro = normalizarTexto(valorFiltro);
    const doc = chofer.documentacion || {};
    const carnet = estadoDocumento(doc.carnetConducir, chofer.estadoDocumentacion);
    const antecedentes = estadoDocumento(doc.antecedentesPenales);
    const estadoOp = normalizarTexto(chofer.estadoOperativo || chofer.datosOperativos?.estadoOperativo);
    const estadoGeneral = normalizarTexto(chofer.estadoDocumentacion || doc.estado);

    if (filtro === "habilitados") return estadoOp === "activo" && carnet !== "Vencido" && antecedentes !== "Vencido";
    if (filtro.includes("vencer") || filtro.includes("pendiente")) return carnet === "Por vencer" || antecedentes === "Por vencer" || estadoGeneral.includes("vence");
    if (filtro.includes("bloquead") || filtro.includes("vencid") || filtro.includes("caduc")) return carnet === "Vencido" || antecedentes === "Vencido" || estadoOp === "inactivo";
    return true;
}

function actualizarTablaChoferes() {
    const texto = document.getElementById("buscador")?.value || "";
    const porFiltro = filtrarPorRadio(choferesCargados, "filtro-choferes", evaluarFiltroChofer);
    renderizarTablaChoferes(buscarPorTexto(porFiltro, texto, obtenerCamposChofer));
}

function inicializarBuscadorYFiltrosChoferes() {
    document.querySelector(".formulario-buscador")?.addEventListener("submit", (e) => e.preventDefault());
    document.getElementById("buscador")?.addEventListener("input", actualizarTablaChoferes);
    for (const radio of document.querySelectorAll('input[name="filtro-choferes"]')) {
        radio.addEventListener("change", actualizarTablaChoferes);
    }
}

//==================================ZONA DE LA TABLA========================================
function renderizarTablaChoferes(choferes) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");
    if (!cuerpoTabla || !Array.isArray(choferes)) return;

    cuerpoTabla.innerHTML = "";

    if (choferes.length === 0) {
        renderizarFilaVaciaTabla(cuerpoTabla, 7, "No se encontraron choferes con los filtros seleccionados.");
    } else {
        for (const chofer of choferes) {
            const personal = chofer.datosPersonales || {};
            const operativos = chofer.datosOperativos || {};
            const doc = chofer.documentacion || {};

            const nombreCompleto = `${chofer.nombre || personal.nombre || ""} ${chofer.apellido || personal.apellido || ""}`.trim() || "Sin nombre";
            const telefono = chofer.telefono || personal.telefono || "-";
            const vehiculo = chofer.vehiculo || operativos.vehiculo || "-";
            const carnet = estadoDocumento(doc.carnetConducir, chofer.estadoDocumentacion);
            const antecedentes = estadoDocumento(doc.antecedentesPenales);
            const estadoOp = chofer.estadoOperativo || operativos.estadoOperativo || "-";

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = chofer.id ?? "";
            fila.innerHTML = `
                <td class="celda-datos">${nombreCompleto}</td>
                <td class="celda-datos">${telefono}</td>
                <td class="celda-datos">${vehiculo}</td>
                <td class="celda-datos">${renderizarEtiquetaEstado(carnet)}</td>
                <td class="celda-datos">${renderizarEtiquetaEstado(antecedentes)}</td>
                <td class="celda-datos">${estadoOp}</td>
            `;
            fila.appendChild(crearCeldaAccionesComun(chofer.id, "idChofer"));
            cuerpoTabla.appendChild(fila);
        }
    }

    if (etiquetaCantidad) {
        etiquetaCantidad.textContent = `Mostrando ${choferes.length} de ${choferesCargados.length} choferes`;
    }
}

//========================ACCIONES DE LA TABLA======================================000

// VER MÁS: Muestra el detalle completo del chofer (datos generales, operativos y documentación)
function verChofer(chofer) {
    if (!chofer) return;

    const personal = chofer.datosPersonales || {};
    const operativos = chofer.datosOperativos || {};
    const doc = chofer.documentacion || {};
    const carnet = doc.carnetConducir || {};
    const antecedentes = doc.antecedentesPenales || {};
    const monotributo = doc.constanciaMonotributo || {};
    const extras = Array.isArray(doc.documentacionAdicional) ? doc.documentacionAdicional : [];

    const lineas = [
        "--- DATOS GENERALES ---",
        `Nombre: ${chofer.nombre || personal.nombre || "-"}`,
        `Apellido: ${chofer.apellido || personal.apellido || "-"}`,
        `DNI: ${chofer.dni || personal.dni || "-"}`,
        `Teléfono: ${chofer.telefono || personal.telefono || "-"}`,
        `Domicilio: ${chofer.domicilio || personal.domicilio || "-"}`,
        "",
        "--- DATOS OPERATIVOS ---",
        `Vehículo: ${chofer.vehiculo || operativos.vehiculo || "-"}`,
        `Estado operativo: ${chofer.estadoOperativo || operativos.estadoOperativo || "-"}`,
        `Estado documentación: ${chofer.estadoDocumentacion || doc.estado || "-"}`,
        `Observaciones: ${chofer.observaciones || operativos.observaciones || "-"}`,
        "",
        "--- DOCUMENTACIÓN ---",
        `Carnet de conducir: ${carnet.archivo || "sin archivo"} (Vto: ${carnet.fechaVencimiento || "-"})`,
        `Antecedentes penales: ${antecedentes.archivo || "sin archivo"} (Vto: ${antecedentes.fechaVencimiento || "-"})`,
        `Constancia de monotributo: ${monotributo.archivo || "sin archivo"}`,
    ];

    if (extras.length > 0) {
        const listaExtras = extras
            .map((item) => `${item.nombre || "Documento"} (${item.archivo || "sin archivo"}, Vto: ${item.fechaVencimiento || "-"})`)
            .join(", ");
        lineas.push(`Documentación adicional: ${listaExtras}`);
    } else {
        lineas.push("Documentación adicional: Ninguna");
    }

    alert(`DETALLE DEL CHOFER\n\n${lineas.join("\n")}`);
}

// EDITAR
function editarChofer(chofer) {
    console.log("Editar chofer:", chofer);
}

// ELIMINAR: Muestra advertencia y saca al chofer
function eliminarChofer(chofer, idRegistro) {
    if (!chofer) return;

    const personal = chofer.datosPersonales || {};
    const nombreCompleto = `${chofer.nombre || personal.nombre || ""} ${chofer.apellido || personal.apellido || ""}`.trim() || "este chofer";
    const confirmado = confirm(
        `¿Estás seguro de que deseás eliminar a "${nombreCompleto}"?\nEsta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    choferesCargados = choferesCargados.filter((ch) => String(ch.id) !== String(idRegistro));
    guardarEnStorage(CLAVE_CHOFERES, choferesCargados);
    refrescarVistasChoferes();
}

// Conecta el menú desplegable (⋮) de la tabla de choferes
function inicializarAccionesChoferes() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_CHOFERES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                choferesCargados = listaActualizada;
            } else {
                const guardados = leerGuardado(CLAVE_CHOFERES) || [];
                choferesCargados = Array.isArray(guardados) ? guardados : (guardados.choferes || []);
            }
            refrescarVistasChoferes();
        },
        alVer: verChofer,
        alEditar: editarChofer,
        alEliminar: eliminarChofer
    });
}

//==========================ALERTAS Y NOTIFICACIONES==========================================
function describirAlertaDocumento(nombreDoc, datosDoc, respaldo = "") {
    const estado = estadoDocumento(datosDoc, respaldo);
    const dias = diasHastaVencimiento(datosDoc?.fechaVencimiento);

    if (estado === "Vencido") {
        return { nivel: "caducado", texto: `${nombreDoc} vencido` };
    }
    if (estado === "Por vencer") {
        if (typeof dias === "number" && dias >= 0) {
            return { nivel: "pendiente", texto: `${nombreDoc} vence en ${dias} días` };
        }
        return { nivel: "pendiente", texto: `${nombreDoc} por vencer` };
    }
    if (estado === "Sin vencimiento" && datosDoc && !datosDoc.fechaVencimiento) {
        return { nivel: "pendiente", texto: `${nombreDoc} sin fecha de vencimiento registrada` };
    }
    return null;
}

function construirAlertasChoferes(choferes) {
    const alertas = [];

    for (const chofer of Array.isArray(choferes) ? choferes : []) {
        const personal = chofer?.datosPersonales || {};
        const doc = chofer?.documentacion || {};
        const nombreCompleto = `${chofer?.nombre || personal.nombre || ""} ${chofer?.apellido || personal.apellido || ""}`.trim() || "Sin nombre";
        const estadoOp = normalizarTexto(chofer?.estadoOperativo || chofer?.datosOperativos?.estadoOperativo);

        const carnetInfo = describirAlertaDocumento("el carnet de conducir", doc.carnetConducir, chofer.estadoDocumentacion);
        const antecedentesInfo = describirAlertaDocumento("antecedentes penales", doc.antecedentesPenales);

        if (carnetInfo && carnetInfo.nivel === "caducado" && antecedentesInfo && antecedentesInfo.nivel === "caducado") {
            alertas.push({
                tipo: "caducado",
                mensaje: `Bloqueo preventivo: ${nombreCompleto} tiene el carnet de conducir y antecedentes penales vencidos.`
            });
        } else {
            if (carnetInfo) {
                alertas.push({
                    tipo: carnetInfo.nivel,
                    mensaje: carnetInfo.nivel === "caducado"
                        ? `Bloqueo: ${nombreCompleto} tiene ${carnetInfo.texto}.`
                        : `Atención: Para ${nombreCompleto}, ${carnetInfo.texto}.`
                });
            }
            if (antecedentesInfo) {
                alertas.push({
                    tipo: antecedentesInfo.nivel,
                    mensaje: antecedentesInfo.nivel === "caducado"
                        ? `Bloqueo: ${nombreCompleto} tiene ${antecedentesInfo.texto}.`
                        : `Atención: Para ${nombreCompleto}, ${antecedentesInfo.texto}.`
                });
            }
        }

        for (const extra of Array.isArray(doc.documentacionAdicional) ? doc.documentacionAdicional : []) {
            const extraInfo = describirAlertaDocumento(extra?.nombre || "Documentación adicional", extra);
            if (extraInfo) {
                alertas.push({
                    tipo: extraInfo.nivel,
                    mensaje: `Atención: Para ${nombreCompleto}, ${extraInfo.texto}.`
                });
            }
        }

        if (estadoOp === "inactivo") {
            alertas.push({
                tipo: "caducado",
                mensaje: `Aviso: El chofer ${nombreCompleto} se encuentra inactivo.`
            });
        }
    }

    return alertas;
}

function actualizarAlertasChoferes() {
    renderizarAlertasEstado("alertas-estado", construirAlertasChoferes(choferesCargados));
}

//=============================ZONA DE DOCUMENTACION GUARDADA==============================
function actualizarComboChoferes() {
    rellenarCombos(
        "#choferes, .js-combo-choferes",
        choferesCargados,
        (ch) => `${ch.nombre || ch.datosPersonales?.nombre || ""} ${ch.apellido || ch.datosPersonales?.apellido || ""}`.trim(),
        "Todos los choferes",
        "todos"
    );
}

function construirDocumentacionChoferes(choferes) {
    const items = [];
    for (const chofer of Array.isArray(choferes) ? choferes : []) {
        const personal = chofer?.datosPersonales || {};
        const doc = chofer?.documentacion;
        if (!doc) continue;

        const choferId = String(chofer?.id ?? "");
        const choferNombre = `${chofer?.nombre || personal.nombre || ""} ${chofer?.apellido || personal.apellido || ""}`.trim();

        const fijos = [
            { tipo: "carnetConducir", nombre: "Carnet de conducir", datos: doc.carnetConducir, respaldo: chofer.estadoDocumentacion },
            { tipo: "antecedentesPenales", nombre: "Antecedentes penales", datos: doc.antecedentesPenales },
            { tipo: "constanciaMonotributo", nombre: "Constancia de monotributo", datos: doc.constanciaMonotributo }
        ];

        for (const f of fijos) {
            if (!f.datos?.archivo) continue;
            const estado = estadoDocumento(f.datos, f.respaldo);
            items.push({
                choferId,
                choferNombre,
                tipo: f.tipo,
                nombreDocumentacion: f.nombre,
                fechaVencimiento: f.datos.fechaVencimiento || null,
                estaVencido: estado === "Vencido" || estaVencida(f.datos.fechaVencimiento),
                porVencer: estado === "Por vencer",
                archivo: f.datos.archivo
            });
        }

        for (const extra of Array.isArray(doc.documentacionAdicional) ? doc.documentacionAdicional : []) {
            if (!extra?.archivo) continue;
            const estado = estadoDocumento(extra);
            items.push({
                choferId,
                choferNombre,
                tipo: "documentacionAdicional",
                nombreDocumentacion: extra.nombre || "Documentación adicional",
                fechaVencimiento: extra.fechaVencimiento || null,
                estaVencido: estado === "Vencido" || estaVencida(extra.fechaVencimiento),
                porVencer: estado === "Por vencer",
                archivo: extra.archivo
            });
        }
    }
    return items;
}

function actualizarDocumentacionChoferes() {
    const choferSel = document.getElementById("choferes")?.value || "todos";
    const estadoSel = document.getElementById("estadoDocumentos")?.value || "todos";
    const texto = document.getElementById("buscador-documentacion")?.value || "";

    const porChofer = esOpcionTodos(choferSel)
        ? documentacionChoferes
        : filtrarPorCombo(documentacionChoferes, choferSel, (item) => item.choferNombre);

    let porEstado = porChofer;
    if (estadoSel === "vencidos") porEstado = porChofer.filter((item) => item.estaVencido);
    if (estadoSel === "por-vencer" || estadoSel === "por vencer") porEstado = porChofer.filter((item) => item.porVencer);

    const campos = (item) => [item.choferNombre, item.tipo, item.nombreDocumentacion, item.fechaVencimiento, item.archivo];
    const visibles = buscarPorTexto(porEstado, texto, campos);

    renderizarListaDocumentacion(
        "documentacion-guardada",
        visibles,
        (item) => `${item.nombreDocumentacion} - ${item.choferNombre}`
    );
}

function inicializarFiltrosDocumentacionChoferes() {
    for (const id of ["choferes", "estadoDocumentos", "buscador-documentacion"]) {
        const el = document.getElementById(id);
        if (!el) continue;
        el.addEventListener(id === "buscador-documentacion" ? "input" : "change", actualizarDocumentacionChoferes);
    }
}

function refrescarVistasChoferes() {
    documentacionChoferes = construirDocumentacionChoferes(choferesCargados);
    actualizarComboChoferes();
    actualizarTablaChoferes();
    actualizarDocumentacionChoferes();
    actualizarAlertasChoferes();
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionChoferes();
    inicializarAccionesChoferes();
    inicializarBuscadorYFiltrosChoferes();
    inicializarFiltrosDocumentacionChoferes();

    choferesCargados = await cargarDatosChoferes();
    refrescarVistasChoferes();
});
