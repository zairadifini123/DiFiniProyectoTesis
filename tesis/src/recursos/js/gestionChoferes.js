//====================IMPORTACIONES==============================
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConAlmacenamiento, guardarEnAlmacenamiento, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_CHOFERES, URL_VEHICULOS } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { estaVencida, estadoDocumento, diasHastaVencimiento } from "./modulos/fechasVencimiento.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";
import {
    inicializarFormularioChofer,
    cargarChoferEnFormulario,
    limpiarFormularioChofer,
    limpiarSiEraChoferEnEdicion,
} from "./modulos/formularioChoferes.js";

//======================VARIABLES=====================================
const seccionesChoferes = ["ver-choferes", "agregar-chofer"];
const CLAVE_CHOFERES = "choferes";
const CLAVE_VEHICULOS = "vehiculos";
let choferesCargados = [];
let vehiculosCargados = [];
let documentacionChoferes = [];

//=============================NAVEGACION====================================
function inicializarNavegacionChoferes() {
    alternarSecciones("ver-choferes", seccionesChoferes);

    const botonAgregar = document.getElementById("btn-agregar-chofer");
    const vinculoVolver = document.querySelector('#agregar-chofer [data-seccion="ver-choferes"]');
    const botonCancelar = document.getElementById("boton-cancelar-chofer");

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            limpiarFormularioChofer();
            const destino = (botonAgregar.dataset && botonAgregar.dataset.seccion) || "agregar-chofer";
            alternarSecciones(destino, seccionesChoferes);
        });
    }
    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            limpiarFormularioChofer();
            const destino = (vinculoVolver.dataset && vinculoVolver.dataset.seccion) || "ver-choferes";
            alternarSecciones(destino, seccionesChoferes);
        });
    }
    if (botonCancelar) {
        botonCancelar.addEventListener("click", () => {
            limpiarFormularioChofer();
            const destino = (botonCancelar.dataset && botonCancelar.dataset.seccion) || "ver-choferes";
            alternarSecciones(destino, seccionesChoferes);
        });
    }
}

//====================================CARGA DE DATOS============================
function extraerListaChoferes(datos) {
    if (Array.isArray(datos)) {
        return datos.filter((item) => item && typeof item === "object");
    }
    if (datos && Array.isArray(datos.choferes)) {
        return datos.choferes.filter((item) => item && typeof item === "object");
    }
    return [];
}

function extraerListaVehiculos(datos) {
    if (Array.isArray(datos)) {
        return datos.filter((item) => item && typeof item === "object");
    }
    if (datos && Array.isArray(datos.vehiculos)) {
        return datos.vehiculos.filter((item) => item && typeof item === "object");
    }
    return [];
}

async function cargarDatosChoferes() {
    await cargarInicialJson(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    const choferes = await sincronizarJsonConAlmacenamiento(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    const lista = extraerListaChoferes(choferes);
    if (lista.length > 0) return lista;
    return extraerListaChoferes(leerGuardado(CLAVE_CHOFERES));
}

async function cargarDatosVehiculos() {
    if (!URL_VEHICULOS) {
        return extraerListaVehiculos(leerGuardado(CLAVE_VEHICULOS));
    }
    await cargarInicialJson(CLAVE_VEHICULOS, URL_VEHICULOS, "vehiculos");
    const vehiculos = await sincronizarJsonConAlmacenamiento(CLAVE_VEHICULOS, URL_VEHICULOS, "vehiculos");
    const lista = extraerListaVehiculos(vehiculos);
    if (lista.length > 0) return lista;
    return extraerListaVehiculos(leerGuardado(CLAVE_VEHICULOS));
}

//=========================================BUSCADOR========================================
function obtenerCamposChofer(chofer) {
    const personal = chofer.datosPersonales || {};
    const operativos = chofer.datosOperativos || {};
    const doc = chofer.documentacion || chofer.documentacionRequerida || {};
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
    const doc = chofer.documentacion || chofer.documentacionRequerida || {};
    const operativos = chofer.datosOperativos || {};
    const carnet = estadoDocumento(doc.carnetConducir, chofer.estadoDocumentacion);
    const antecedentes = estadoDocumento(doc.antecedentesPenales);
    const estadoOp = normalizarTexto(chofer.estadoOperativo || operativos.estadoOperativo);
    const estadoGeneral = normalizarTexto(chofer.estadoDocumentacion || doc.estado);

    if (filtro === "habilitados") return estadoOp === "activo" && carnet !== "Vencido" && antecedentes !== "Vencido";
    if (filtro.includes("vencer") || filtro.includes("pendiente")) return carnet === "Por vencer" || carnet === "Vence hoy" || antecedentes === "Por vencer" || antecedentes === "Vence hoy" || estadoGeneral.includes("vence");
    if (filtro.includes("bloquead") || filtro.includes("vencid") || filtro.includes("caduc")) return carnet === "Vencido" || antecedentes === "Vencido" || estadoOp === "inactivo";
    return true;
}

function actualizarTablaChoferes() {
    const campoBuscador = document.getElementById("buscador");
    const texto = campoBuscador ? campoBuscador.value : "";
    const porFiltro = filtrarPorRadio(choferesCargados, "filtro-choferes", evaluarFiltroChofer);
    renderizarTablaChoferes(buscarPorTexto(porFiltro, texto, obtenerCamposChofer));
}

function inicializarBuscadorYFiltrosChoferes() {
    const formulario = document.querySelector(".formulario-buscador");
    const campoBuscador = document.getElementById("buscador");

    if (formulario) {
        formulario.addEventListener("submit", (e) => e.preventDefault());
    }
    if (campoBuscador) {
        campoBuscador.addEventListener("input", actualizarTablaChoferes);
    }
    const radios = document.querySelectorAll('input[name="filtro-choferes"]');
    for (let i = 0; i < radios.length; i++) {
        radios[i].addEventListener("change", actualizarTablaChoferes);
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
        for (let i = 0; i < choferes.length; i++) {
            const chofer = choferes[i];
            if (!chofer) continue;
            const personal = chofer.datosPersonales || {};
            const operativos = chofer.datosOperativos || {};
            const doc = chofer.documentacion || chofer.documentacionRequerida || {};

            const nombreCompleto = `${chofer.nombre || personal.nombre || ""} ${chofer.apellido || personal.apellido || ""}`.trim() || "Sin nombre";
            const telefono = chofer.telefono || personal.telefono || "-";
            const vehiculo = chofer.vehiculo || operativos.vehiculo || "-";
            const carnet = estadoDocumento(doc.carnetConducir, chofer.estadoDocumentacion);
            const antecedentes = estadoDocumento(doc.antecedentesPenales);
            const estadoOp = chofer.estadoOperativo || operativos.estadoOperativo || "-";

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = chofer.id !== undefined && chofer.id !== null ? String(chofer.id) : "";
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

//========================ACCIONES DE LA TABLA======================================

// VER MÁS: Muestra el detalle completo del chofer (datos generales, operativos y documentación)
function verChofer(chofer) {
    if (!chofer) return;

    const personal = chofer.datosPersonales || {};
    const operativos = chofer.datosOperativos || {};
    const doc = chofer.documentacion || chofer.documentacionRequerida || {};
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
        const listaExtras = [];
        for (let i = 0; i < extras.length; i++) {
            const item = extras[i] || {};
            listaExtras.push(`${item.nombre || item.nombreDocumentacion || "Documento"} (${item.archivo || "sin archivo"}, Vto: ${item.fechaVencimiento || "-"})`);
        }
        lineas.push(`Documentación adicional: ${listaExtras.join(", ")}`);
    } else {
        lineas.push("Documentación adicional: Ninguna");
    }

    alert(`DETALLE DEL CHOFER\n\n${lineas.join("\n")}`);
}

function obtenerChoferActualizado(chofer, idRegistro) {
    const lista = extraerListaChoferes(leerGuardado(CLAVE_CHOFERES));
    const fuente = lista.length > 0 ? lista : choferesCargados;

    if (idRegistro !== undefined && idRegistro !== null) {
        for (let i = 0; i < fuente.length; i++) {
            const registro = fuente[i];
            if (registro && String(registro.id) === String(idRegistro)) {
                return registro;
            }
        }
    }
    return chofer;
}

// EDITAR: Abre el formulario y carga el chofer seleccionado
function editarChofer(chofer, idRegistro) {
    const choferObjetivo = obtenerChoferActualizado(chofer, idRegistro);
    if (!choferObjetivo) return;

    alternarSecciones("agregar-chofer", seccionesChoferes);
    cargarChoferEnFormulario(choferObjetivo);
}

// ELIMINAR: Muestra advertencia y saca al chofer
function eliminarChofer(chofer, idRegistro) {
    let idObjetivo = chofer ? chofer.id : null;
    if (idRegistro !== undefined && idRegistro !== null && idRegistro !== "") {
        idObjetivo = idRegistro;
    }
    if (idObjetivo === undefined || idObjetivo === null || idObjetivo === "") return;

    const objetivo = obtenerChoferActualizado(chofer, idObjetivo);
    const personal = (objetivo && objetivo.datosPersonales) || {};
    const nombreCompleto = `${(objetivo && objetivo.nombre) || personal.nombre || ""} ${(objetivo && objetivo.apellido) || personal.apellido || ""}`.trim() || "este chofer";
    const confirmado = confirm(
        `¿Estás seguro de que deseás eliminar a "${nombreCompleto}"?\nEsta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    limpiarSiEraChoferEnEdicion(idObjetivo);

    choferesCargados = choferesCargados.filter((ch) => String(ch.id) !== String(idObjetivo));
    guardarEnAlmacenamiento(CLAVE_CHOFERES, choferesCargados);
    refrescarVistasChoferes();
}

// Conecta el menú desplegable (⋮) de la tabla de choferes
function inicializarAccionesChoferes() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_CHOFERES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                choferesCargados = extraerListaChoferes(listaActualizada);
            } else {
                choferesCargados = extraerListaChoferes(leerGuardado(CLAVE_CHOFERES));
            }
            refrescarVistasChoferes();
        },
        alVer: verChofer,
        alEditar: editarChofer,
        alEliminar: eliminarChofer
    });
}

//==========================ALERTAS Y NOTIFICACIONES==========================================
function formatearNombreDocumentoAlerta(nombreDoc) {
    const limpio = String(nombreDoc || "Documentación").trim();
    const normalizado = normalizarTexto(limpio);

    if (normalizado === "carnet de conducir" || normalizado === "el carnet de conducir") {
        return { articulo: "El", nombre: "carnet de conducir", plural: false };
    }
    if (normalizado === "antecedentes penales") {
        return { articulo: "Los", nombre: "antecedentes penales", plural: true };
    }
    return { articulo: "La", nombre: limpio, plural: false };
}

function describirAlertaDocumento(nombreDoc, datosDoc, nombreChofer, respaldo) {
    const estado = estadoDocumento(datosDoc, respaldo || "");
    const fechaVenc = datosDoc && datosDoc.fechaVencimiento ? datosDoc.fechaVencimiento : null;
    const dias = diasHastaVencimiento(fechaVenc);
    const docInfo = formatearNombreDocumentoAlerta(nombreDoc);
    const sujeto = `${docInfo.articulo.toLowerCase()} ${docInfo.nombre} de ${nombreChofer}`;

    if (estado === "Vencido" || (typeof dias === "number" && dias < 0)) {
        const verbo = docInfo.plural ? "están vencidos" : "está vencido";
        return { nivel: "caducado", texto: `${sujeto} ${verbo}` };
    }
    if (typeof dias === "number" && dias === 0) {
        const verbo = docInfo.plural ? "vencen hoy" : "vence hoy";
        return { nivel: "pendiente", texto: `${sujeto} ${verbo}` };
    }
    if (estado === "Por vencer") {
        if (typeof dias === "number" && dias > 0) {
            const unidad = dias === 1 ? "día" : "días";
            const verbo = docInfo.plural ? "vencen" : "vence";
            return { nivel: "pendiente", texto: `${sujeto} ${verbo} en ${dias} ${unidad}` };
        }
        const verbo = docInfo.plural ? "están por vencer" : "está por vencer";
        return { nivel: "pendiente", texto: `${sujeto} ${verbo}` };
    }
    if (estado === "Sin vencimiento" && datosDoc && !fechaVenc) {
        const verbo = docInfo.plural ? "no tienen" : "no tiene";
        return { nivel: "pendiente", texto: `${sujeto} ${verbo} fecha de vencimiento registrada` };
    }
    return null;
}

function construirAlertasChoferes(choferes) {
    const alertas = [];
    const lista = Array.isArray(choferes) ? choferes : [];

    for (let i = 0; i < lista.length; i++) {
        const chofer = lista[i];
        if (!chofer) continue;
        const personal = chofer.datosPersonales || {};
        const operativos = chofer.datosOperativos || {};
        const doc = chofer.documentacion || chofer.documentacionRequerida || {};
        const nombreCompleto = `${chofer.nombre || personal.nombre || ""} ${chofer.apellido || personal.apellido || ""}`.trim() || "Sin nombre";
        const estadoOp = normalizarTexto(chofer.estadoOperativo || operativos.estadoOperativo);

        const carnetInfo = describirAlertaDocumento("carnet de conducir", doc.carnetConducir, nombreCompleto, chofer.estadoDocumentacion);
        const antecedentesInfo = describirAlertaDocumento("antecedentes penales", doc.antecedentesPenales, nombreCompleto, "");

        if (carnetInfo && carnetInfo.nivel === "caducado" && antecedentesInfo && antecedentesInfo.nivel === "caducado") {
            alertas.push({
                tipo: "caducado",
                mensaje: `Bloqueo preventivo: el carnet de conducir y los antecedentes penales de ${nombreCompleto} están vencidos.`
            });
        } else {
            if (carnetInfo) {
                const textoCarnet = carnetInfo.texto.charAt(0).toUpperCase() + carnetInfo.texto.slice(1);
                alertas.push({
                    tipo: carnetInfo.nivel,
                    mensaje: carnetInfo.nivel === "caducado"
                        ? `Bloqueo: ${textoCarnet}.`
                        : `Atención: ${textoCarnet}.`
                });
            }
            if (antecedentesInfo) {
                const textoAnt = antecedentesInfo.texto.charAt(0).toUpperCase() + antecedentesInfo.texto.slice(1);
                alertas.push({
                    tipo: antecedentesInfo.nivel,
                    mensaje: antecedentesInfo.nivel === "caducado"
                        ? `Bloqueo: ${textoAnt}.`
                        : `Atención: ${textoAnt}.`
                });
            }
        }

        const extras = Array.isArray(doc.documentacionAdicional) ? doc.documentacionAdicional : [];
        for (let j = 0; j < extras.length; j++) {
            const extra = extras[j];
            if (!extra) continue;
            const extraInfo = describirAlertaDocumento(extra.nombre || extra.nombreDocumentacion || "Documentación adicional", extra, nombreCompleto, "");
            if (extraInfo) {
                const textoExtra = extraInfo.texto.charAt(0).toUpperCase() + extraInfo.texto.slice(1);
                alertas.push({
                    tipo: extraInfo.nivel,
                    mensaje: `Atención: ${textoExtra}.`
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
        (ch) => {
            const personal = ch.datosPersonales || {};
            return `${ch.nombre || personal.nombre || ""} ${ch.apellido || personal.apellido || ""}`.trim();
        },
        "Todos los choferes",
        "todos"
    );
}

function construirDocumentacionChoferes(choferes) {
    const items = [];
    const lista = Array.isArray(choferes) ? choferes : [];

    for (let i = 0; i < lista.length; i++) {
        const chofer = lista[i];
        if (!chofer) continue;
        const personal = chofer.datosPersonales || {};
        const doc = chofer.documentacion || chofer.documentacionRequerida;
        if (!doc) continue;

        const choferId = chofer.id !== undefined && chofer.id !== null ? String(chofer.id) : "";
        const choferNombre = `${chofer.nombre || personal.nombre || ""} ${chofer.apellido || personal.apellido || ""}`.trim();

        const fijos = [
            { tipo: "carnetConducir", nombre: "Carnet de conducir", datos: doc.carnetConducir, respaldo: chofer.estadoDocumentacion },
            { tipo: "antecedentesPenales", nombre: "Antecedentes penales", datos: doc.antecedentesPenales, respaldo: "" },
            { tipo: "constanciaMonotributo", nombre: "Constancia de monotributo", datos: doc.constanciaMonotributo, respaldo: "" }
        ];

        for (let j = 0; j < fijos.length; j++) {
            const f = fijos[j];
            if (!f.datos || !f.datos.archivo) continue;
            const estado = estadoDocumento(f.datos, f.respaldo);
            items.push({
                choferId: choferId,
                choferNombre: choferNombre,
                tipo: f.tipo,
                nombreDocumentacion: f.nombre,
                fechaVencimiento: f.datos.fechaVencimiento || null,
                estaVencido: estado === "Vencido" || estaVencida(f.datos.fechaVencimiento),
                porVencer: estado === "Por vencer" || estado === "Vence hoy",
                archivo: f.datos.archivo
            });
        }

        const extras = Array.isArray(doc.documentacionAdicional) ? doc.documentacionAdicional : [];
        for (let j = 0; j < extras.length; j++) {
            const extra = extras[j];
            if (!extra || !extra.archivo) continue;
            const estado = estadoDocumento(extra, "");
            items.push({
                choferId: choferId,
                choferNombre: choferNombre,
                tipo: "documentacionAdicional",
                nombreDocumentacion: extra.nombre || extra.nombreDocumentacion || "Documentación adicional",
                fechaVencimiento: extra.fechaVencimiento || null,
                estaVencido: estado === "Vencido" || estaVencida(extra.fechaVencimiento),
                porVencer: estado === "Por vencer" || estado === "Vence hoy",
                archivo: extra.archivo
            });
        }
    }
    return items;
}

function actualizarDocumentacionChoferes() {
    const comboChofer = document.getElementById("choferes");
    const comboEstado = document.getElementById("estadoDocumentos");
    const campoBuscador = document.getElementById("buscador-documentacion");

    const choferSel = comboChofer ? comboChofer.value : "todos";
    const estadoSel = comboEstado ? comboEstado.value : "todos";
    const texto = campoBuscador ? campoBuscador.value : "";

    const porChofer = esOpcionTodos(choferSel)
        ? documentacionChoferes
        : filtrarPorCombo(documentacionChoferes, choferSel, (item) => item.choferNombre);

    let porEstado = porChofer;
    if (estadoSel === "vencidos") {
        porEstado = porChofer.filter((item) => item.estaVencido);
    } else if (estadoSel === "por-vencer" || estadoSel === "por vencer") {
        porEstado = porChofer.filter((item) => item.porVencer);
    }

    const campos = (item) => [item.choferNombre, item.tipo, item.nombreDocumentacion, item.fechaVencimiento, item.archivo];
    const visibles = buscarPorTexto(porEstado, texto, campos);

    renderizarListaDocumentacion(
        "documentacion-guardada",
        visibles,
        (item) => `${item.nombreDocumentacion} - ${item.choferNombre}`
    );
}

function inicializarFiltrosDocumentacionChoferes() {
    const ids = ["choferes", "estadoDocumentos", "buscador-documentacion"];
    for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const el = document.getElementById(id);
        if (!el) continue;
        const evento = id === "buscador-documentacion" ? "input" : "change";
        el.addEventListener(evento, actualizarDocumentacionChoferes);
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
    vehiculosCargados = await cargarDatosVehiculos();

    inicializarFormularioChofer({
        claveStorage: CLAVE_CHOFERES,
        vehiculos: vehiculosCargados,
        alGuardar: (listaActualizada) => {
            choferesCargados = extraerListaChoferes(listaActualizada);
            refrescarVistasChoferes();
            alternarSecciones("ver-choferes", seccionesChoferes);
        },
    });

    refrescarVistasChoferes();
});
