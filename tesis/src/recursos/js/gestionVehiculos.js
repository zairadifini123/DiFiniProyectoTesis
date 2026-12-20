//------IMPORTACIONES--------
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage } from "./modulos/almacenamientoLocal.js";
import { URL_VEHICULOS } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { estadoDocumento, diasHastaVencimiento } from "./modulos/fechasVencimiento.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";

//------------VARIABLES-----------------------
const seccionesVehiculos = ["ver-vehiculos", "agregar-vehiculo"];
const CLAVE_VEHICULOS = "vehiculos";
let vehiculosCargados = [];
let documentacionVehiculos = [];

//------------NAVEGACIÓN----------------------
function inicializarNavegacionVehiculos() {
    alternarSecciones("ver-vehiculos", seccionesVehiculos);

    const botonAgregar = document.getElementById("btn-agregar-vehiculo");
    const vinculoVolver = document.querySelector('#agregar-vehiculo [data-seccion="ver-vehiculos"]');
    const botonCancelar = document.getElementById("boton-cancelar");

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

    if (botonCancelar) {
        botonCancelar.addEventListener("click", () => {
            alternarSecciones("ver-vehiculos", seccionesVehiculos);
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
function renderizarTablaVehiculos(vehiculos) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(vehiculos)) return;

    cuerpoTabla.innerHTML = "";

    if (vehiculos.length === 0) {
        renderizarFilaVaciaTabla(cuerpoTabla, 8, "No se encontraron vehículos con los filtros seleccionados.");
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

            const estadoItv = estadoDocumento(itv, itv.estado || "Sin dato");
            const estadoSeguro = estadoDocumento(seguro, seguro.estado || "Sin dato");
            const estadoUnidad = datosGenerales.estadoUnidad || "";

            fila.innerHTML = `
                <td class="celda-datos">${patente}</td>
                <td class="celda-datos">${marcaModelo}</td>
                <td class="celda-datos">${kilometraje}</td>
                <td class="celda-datos">${titularidad}</td>
                <td class="celda-datos">${renderizarEtiquetaEstado(estadoItv)}</td>
                <td class="celda-datos">${renderizarEtiquetaEstado(estadoSeguro)}</td>
                <td class="celda-datos">${estadoUnidad}</td>
            `;

            fila.appendChild(crearCeldaAccionesComun(vehiculo.id, "idVehiculo"));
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
    const doc = vehiculo.documentacion || {};
    return [
        datos.patente,
        datos.marcaModelo,
        datos.titularidad,
        datos.estadoUnidad,
        estadoDocumento(doc.itv, doc.itv?.estado),
        estadoDocumento(doc.seguro, doc.seguro?.estado)
    ];
}

function evaluarFiltroVehiculo(vehiculo, valorFiltro) {
    const filtro = normalizarTexto(valorFiltro);
    const doc = vehiculo.documentacion || {};
    const itv = estadoDocumento(doc.itv, doc.itv?.estado);
    const seguro = estadoDocumento(doc.seguro, doc.seguro?.estado);
    const unidad = normalizarTexto(vehiculo.datosGenerales?.estadoUnidad);

    if (filtro === "habilitados") {
        return itv === "Vigente" && seguro === "Vigente" && !unidad.includes("inactiv") && !unidad.includes("baja");
    }
    if (filtro === "doc por vencer" || filtro === "doc. por vencer") {
        return itv === "Por vencer" || seguro === "Por vencer";
    }
    if (filtro === "bloqueados/vencidos" || filtro === "bloqueados vencidos") {
        return itv === "Vencido" || seguro === "Vencido" || unidad.includes("inactiv") || unidad.includes("baja");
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

//------------ALERTAS DE ESTADO---------------
function describirAlertaDocumentoVehiculo(nombreDoc, datosDoc) {
    if (!datosDoc) return null;

    const estado = estadoDocumento(datosDoc, datosDoc.estado);
    const dias = diasHastaVencimiento(datosDoc.fechaVencimiento);

    if (estado === "Vencido") {
        return { nivel: "caducado", texto: `${nombreDoc} vencido` };
    }
    if (estado === "Por vencer") {
        if (typeof dias === "number" && dias >= 0) {
            return { nivel: "pendiente", texto: `${nombreDoc} vence en ${dias} días` };
        }
        return { nivel: "pendiente", texto: `${nombreDoc} por vencer` };
    }
    return null;
}

function construirAlertasVehiculos(vehiculos) {
    const alertas = [];

    for (const vehiculo of Array.isArray(vehiculos) ? vehiculos : []) {
        const datos = vehiculo?.datosGenerales || {};
        const doc = vehiculo?.documentacion || {};
        const patente = datos.patente || "Sin patente";
        const estadoUnidadRaw = datos.estadoUnidad || "";
        const estadoUnidad = normalizarTexto(estadoUnidadRaw);

        const itvInfo = describirAlertaDocumentoVehiculo("la ITV/VTV", doc.itv);
        const seguroInfo = describirAlertaDocumentoVehiculo("el seguro", doc.seguro);
        const tarjetaInfo = describirAlertaDocumentoVehiculo("la tarjeta del vehículo", doc.tarjetaVehiculo);

        if (itvInfo && itvInfo.nivel === "caducado" && seguroInfo && seguroInfo.nivel === "caducado") {
            alertas.push({
                tipo: "caducado",
                mensaje: `Bloqueo preventivo: La unidad ${patente} tiene la ITV/VTV y el seguro vencidos y no puede asignarse a recorridos hasta renovarlos.`
            });
        } else {
            if (itvInfo) {
                alertas.push({
                    tipo: itvInfo.nivel,
                    mensaje: itvInfo.nivel === "caducado"
                        ? `Bloqueo: En la unidad ${patente}, ${itvInfo.texto}.`
                        : `Atención: ${itvInfo.texto.charAt(0).toUpperCase() + itvInfo.texto.slice(1)} de la unidad ${patente}.`
                });
            }
            if (seguroInfo) {
                alertas.push({
                    tipo: seguroInfo.nivel,
                    mensaje: seguroInfo.nivel === "caducado"
                        ? `Bloqueo: En la unidad ${patente}, ${seguroInfo.texto}.`
                        : `Atención: ${seguroInfo.texto.charAt(0).toUpperCase() + seguroInfo.texto.slice(1)} de la unidad ${patente}.`
                });
            }
        }

        if (tarjetaInfo) {
            alertas.push({
                tipo: tarjetaInfo.nivel,
                mensaje: tarjetaInfo.nivel === "caducado"
                    ? `Bloqueo: En la unidad ${patente}, ${tarjetaInfo.texto}.`
                    : `Atención: ${tarjetaInfo.texto.charAt(0).toUpperCase() + tarjetaInfo.texto.slice(1)} de la unidad ${patente}.`
            });
        }

        for (const extra of Array.isArray(vehiculo?.documentacionAdicional) ? vehiculo.documentacionAdicional : []) {
            const extraInfo = describirAlertaDocumentoVehiculo(extra?.nombre || "Documentación adicional", extra);
            if (extraInfo) {
                alertas.push({
                    tipo: extraInfo.nivel,
                    mensaje: extraInfo.nivel === "caducado"
                        ? `Bloqueo: En la unidad ${patente}, ${extraInfo.texto}.`
                        : `Atención: ${extraInfo.texto.charAt(0).toUpperCase() + extraInfo.texto.slice(1)} (${patente}).`
                });
            }
        }

        if (!doc.itv?.archivo) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: La unidad ${patente} no tiene archivo de ITV/VTV cargado.`
            });
        }
        if (!doc.seguro?.archivo) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: La unidad ${patente} no tiene archivo de seguro cargado.`
            });
        }
        if (!doc.tarjetaVehiculo?.archivo) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: La unidad ${patente} no tiene archivo de tarjeta verde/azul cargado.`
            });
        }

        if (estadoUnidad.includes("inactiv") || estadoUnidad.includes("baja") || estadoUnidad.includes("bloque")) {
            alertas.push({
                tipo: "caducado",
                mensaje: `Bloqueo: La unidad ${patente} figura como "${estadoUnidadRaw}".`
            });
        } else if (estadoUnidad.includes("taller") || estadoUnidad.includes("manten") || estadoUnidad.includes("revis")) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Aviso: La unidad ${patente} figura en estado "${estadoUnidadRaw}".`
            });
        }
    }

    return alertas;
}

function actualizarAlertasVehiculos() {
    renderizarAlertasEstado("alertas-estado", construirAlertasVehiculos(vehiculosCargados));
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
            documentacionVehiculos = construirDocumentacionVehiculos(vehiculosCargados);
            actualizarCombosVehiculos();
            actualizarTablaVehiculos();
            actualizarDocumentacionVehiculos();
            actualizarAlertasVehiculos();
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

//------------DOCUMENTACIÓN GUARDADA-----------
function construirDocumentacionVehiculos(vehiculos) {
    const items = [];
    for (const v of Array.isArray(vehiculos) ? vehiculos : []) {
        const datos = v?.datosGenerales || {};
        const doc = v?.documentacion || {};
        const vehiculoId = String(v?.id ?? "");
        const marcaModelo = datos.marcaModelo || "";
        const patente = datos.patente || "";

        const fijos = [
            { nombre: "ITV/VTV", datos: doc.itv },
            { nombre: "Seguro", datos: doc.seguro },
            { nombre: "Tarjeta verde/azul", datos: doc.tarjetaVehiculo }
        ];

        for (const f of fijos) {
            if (!f.datos?.archivo) continue;
            items.push({ vehiculoId, marcaModelo, patente, nombre: f.nombre, archivo: f.datos.archivo });
        }

        for (const extra of Array.isArray(v?.documentacionAdicional) ? v.documentacionAdicional : []) {
            if (!extra?.archivo) continue;
            items.push({ vehiculoId, marcaModelo, patente, nombre: extra.nombre || "Documentación adicional", archivo: extra.archivo });
        }
    }
    return items;
}

function actualizarDocumentacionVehiculos() {
    const vehiculoSel = document.getElementById("vehiculos-documentacion")?.value || "todos";
    const patenteSel = document.getElementById("patentes-documentacion")?.value || "todos";

    const porVehiculo = esOpcionTodos(vehiculoSel)
        ? documentacionVehiculos
        : filtrarPorCombo(documentacionVehiculos, vehiculoSel, (item) => item.marcaModelo);

    const porPatente = esOpcionTodos(patenteSel)
        ? porVehiculo
        : filtrarPorCombo(porVehiculo, patenteSel, (item) => item.patente);

    renderizarListaDocumentacion(
        "documentacion-guardada",
        porPatente,
        (item) => `${item.nombre} - ${item.patente || item.marcaModelo}`
    );
}

function inicializarFiltrosDocumentacionVehiculos() {
    document.getElementById("vehiculos-documentacion")?.addEventListener("change", actualizarDocumentacionVehiculos);
    document.getElementById("patentes-documentacion")?.addEventListener("change", actualizarDocumentacionVehiculos);
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionVehiculos();
    inicializarAccionesVehiculos();
    inicializarBuscadorYFiltrosVehiculos();
    inicializarFiltrosDocumentacionVehiculos();

    vehiculosCargados = await cargarDatosVehiculos();
    documentacionVehiculos = construirDocumentacionVehiculos(vehiculosCargados);

    actualizarCombosVehiculos();
    actualizarTablaVehiculos();
    actualizarDocumentacionVehiculos();
    actualizarAlertasVehiculos();
});
