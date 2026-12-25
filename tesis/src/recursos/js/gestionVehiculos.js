//====================IMPORTACIONES==============================
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConAlmacenamiento, guardarEnAlmacenamiento, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_VEHICULOS } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo, filtrarPorRadio } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { estadoDocumento, diasHastaVencimiento } from "./modulos/fechasVencimiento.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";
import {
    inicializarFormularioVehiculo,
    cargarVehiculoEnFormulario,
    limpiarFormularioVehiculo,
    limpiarSiEraVehiculoEnEdicion,
} from "./modulos/formularioVehiculos.js";

//======================VARIABLES=====================================
const seccionesVehiculos = ["ver-vehiculos", "agregar-vehiculo"];
const CLAVE_VEHICULOS = "vehiculos";
let vehiculosCargados = [];
let documentacionVehiculos = [];

//=============================NAVEGACION====================================
function inicializarNavegacionVehiculos() {
    alternarSecciones("ver-vehiculos", seccionesVehiculos);

    const botonAgregar = document.getElementById("btn-agregar-vehiculo");
    const vinculoVolver = document.querySelector('#agregar-vehiculo [data-seccion="ver-vehiculos"]');
    const botonCancelar = document.getElementById("boton-cancelar");

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            limpiarFormularioVehiculo();
            const destino = (botonAgregar.dataset && botonAgregar.dataset.seccion) || "agregar-vehiculo";
            alternarSecciones(destino, seccionesVehiculos);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            limpiarFormularioVehiculo();
            const destino = (vinculoVolver.dataset && vinculoVolver.dataset.seccion) || "ver-vehiculos";
            alternarSecciones(destino, seccionesVehiculos);
        });
    }

    if (botonCancelar) {
        botonCancelar.addEventListener("click", () => {
            limpiarFormularioVehiculo();
            alternarSecciones("ver-vehiculos", seccionesVehiculos);
        });
    }
}

//====================================CARGA DE DATOS============================
function extraerListaVehiculos(datos) {
    if (Array.isArray(datos)) {
        return datos.filter((item) => item && typeof item === "object");
    }
    if (datos && Array.isArray(datos.vehiculos)) {
        return datos.vehiculos.filter((item) => item && typeof item === "object");
    }
    return [];
}

async function cargarDatosVehiculos() {
    await cargarInicialJson(CLAVE_VEHICULOS, URL_VEHICULOS, "vehiculos");
    const vehiculos = await sincronizarJsonConAlmacenamiento(CLAVE_VEHICULOS, URL_VEHICULOS, "vehiculos");
    const lista = extraerListaVehiculos(vehiculos);
    if (lista.length > 0) return lista;
    return extraerListaVehiculos(leerGuardado(CLAVE_VEHICULOS));
}

//=========================================BUSCADOR========================================
function obtenerCamposVehiculo(vehiculo) {
    const datos = vehiculo.datosGenerales || {};
    const doc = vehiculo.documentacion || {};
    const itv = doc.itv || {};
    const seguro = doc.seguro || {};
    return [
        datos.patente,
        datos.marcaModelo,
        datos.titularidad,
        datos.estadoUnidad,
        estadoDocumento(itv, itv.estado),
        estadoDocumento(seguro, seguro.estado)
    ];
}

//============================FILTROS========================================
function evaluarFiltroVehiculo(vehiculo, valorFiltro) {
    const filtro = normalizarTexto(valorFiltro);
    const datos = vehiculo.datosGenerales || {};
    const doc = vehiculo.documentacion || {};
    const itv = doc.itv || {};
    const seguro = doc.seguro || {};
    const estadoItv = estadoDocumento(itv, itv.estado);
    const estadoSeguro = estadoDocumento(seguro, seguro.estado);
    const unidad = normalizarTexto(datos.estadoUnidad);

    if (filtro === "habilitados") {
        return estadoItv === "Vigente" && estadoSeguro === "Vigente" && !unidad.includes("inactiv") && !unidad.includes("baja");
    }
    if (filtro === "doc por vencer" || filtro === "doc. por vencer") {
        return estadoItv === "Por vencer" || estadoItv === "Vence hoy" || estadoSeguro === "Por vencer" || estadoSeguro === "Vence hoy";
    }
    if (filtro === "bloqueados/vencidos" || filtro === "bloqueados vencidos") {
        return estadoItv === "Vencido" || estadoSeguro === "Vencido" || unidad.includes("inactiv") || unidad.includes("baja");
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

//==================================ZONA DE LA TABLA========================================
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
            fila.dataset.id = vehiculo.id != null ? String(vehiculo.id) : "";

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

//========================ACCIONES DE LA TABLA======================================
// VER MÁS: Muestra el detalle completo del vehículo (datos generales y documentación)
function verVehiculo(vehiculo) {
    if (!vehiculo) return;

    const datos = vehiculo.datosGenerales || {};
    const doc = vehiculo.documentacion || {};
    const itv = doc.itv || {};
    const seguro = doc.seguro || {};
    const tarjeta = doc.tarjetaVehiculo || {};
    const extras = Array.isArray(vehiculo.documentacionAdicional) ? vehiculo.documentacionAdicional : [];

    const lineas = [
        "--- DATOS GENERALES ---",
        `Patente: ${datos.patente || "-"}`,
        `Marca / Modelo: ${datos.marcaModelo || "-"}`,
        `Titularidad: ${datos.titularidad || "-"}`,
        `Estado de unidad: ${datos.estadoUnidad || "-"}`,
        `Cantidad de pasajeros: ${datos.cantidadPasajeros ?? "-"}`,
        `Kilometraje actual: ${datos.kilometrajeActual ?? "-"}`,
        `Descripción: ${datos.descripcion || "-"}`,
        "",
        "--- DOCUMENTACIÓN ---",
        `ITV/VTV: ${itv.archivo || "sin archivo"} (Estado: ${itv.estado || "-"}, Vto: ${itv.fechaVencimiento || "-"})`,
        `Seguro: ${seguro.archivo || "sin archivo"} (Estado: ${seguro.estado || "-"}, Vto: ${seguro.fechaVencimiento || "-"})`,
        `Tarjeta del vehículo: ${tarjeta.archivo || "sin archivo"} (Estado: ${tarjeta.estado || "-"})`,
    ];

    if (extras.length > 0) {
        const listaExtras = extras
            .map((item) => `${item.nombre || "Documento"} (${item.archivo || "sin archivo"}, Vto: ${item.fechaVencimiento || "-"})`)
            .join(", ");
        lineas.push(`Documentación adicional: ${listaExtras}`);
    } else {
        lineas.push("Documentación adicional: Ninguna");
    }

    alert(`DETALLE DEL VEHÍCULO\n\n${lineas.join("\n")}`);
}

function obtenerVehiculoActualizado(vehiculo, idRegistro) {
    const lista = extraerListaVehiculos(leerGuardado(CLAVE_VEHICULOS));
    const fuente = lista.length > 0 ? lista : vehiculosCargados;

    if (idRegistro !== undefined && idRegistro !== null) {
        for (let i = 0; i < fuente.length; i++) {
            const registro = fuente[i];
            if (registro && String(registro.id) === String(idRegistro)) {
                return registro;
            }
        }
    }
    return vehiculo;
}

// EDITAR: Abre el formulario y carga el vehículo seleccionado
function editarVehiculo(vehiculo, idRegistro) {
    const vehiculoObjetivo = obtenerVehiculoActualizado(vehiculo, idRegistro);
    if (!vehiculoObjetivo) return;

    alternarSecciones("agregar-vehiculo", seccionesVehiculos);
    cargarVehiculoEnFormulario(vehiculoObjetivo);
}

// ELIMINAR: Muestra advertencia y saca el vehículo
function eliminarVehiculo(vehiculo, idRegistro) {
    const idObjetivo = idRegistro !== undefined && idRegistro !== null && idRegistro !== ""
        ? idRegistro
        : (vehiculo && vehiculo.id);
    if (idObjetivo === undefined || idObjetivo === null || idObjetivo === "") return;

    const objetivo = obtenerVehiculoActualizado(vehiculo, idObjetivo);
    const datosGenerales = (objetivo && objetivo.datosGenerales) || {};
    const patente = datosGenerales.patente || "este vehículo";
    const confirmado = confirm(
        `¿Estás seguro de que deseás eliminar el vehículo "${patente}"?\nEsta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    limpiarSiEraVehiculoEnEdicion(idObjetivo);

    vehiculosCargados = vehiculosCargados.filter((v) => String(v.id) !== String(idObjetivo));
    guardarEnAlmacenamiento(CLAVE_VEHICULOS, vehiculosCargados);
    refrescarVistasVehiculos();
}

function inicializarAccionesVehiculos() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_VEHICULOS,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                vehiculosCargados = extraerListaVehiculos(listaActualizada);
            } else {
                vehiculosCargados = extraerListaVehiculos(leerGuardado(CLAVE_VEHICULOS));
            }
            refrescarVistasVehiculos();
        },
        alVer: verVehiculo,
        alEditar: editarVehiculo,
        alEliminar: eliminarVehiculo
    });
}

//==========================ALERTAS Y NOTIFICACIONES==========================================
function describirAlertaDocumentoVehiculo(nombreDoc, datosDoc) {
    if (!datosDoc) return null;

    const estado = estadoDocumento(datosDoc, datosDoc.estado);
    const dias = diasHastaVencimiento(datosDoc.fechaVencimiento);

    if (estado === "Vencido" || (typeof dias === "number" && dias < 0)) {
        return { nivel: "caducado", texto: `${nombreDoc} vencido` };
    }
    if (typeof dias === "number" && dias === 0) {
        return { nivel: "pendiente", texto: `${nombreDoc} vence hoy` };
    }
    if (estado === "Por vencer") {
        if (typeof dias === "number" && dias > 0) {
            const unidad = dias === 1 ? "día" : "días";
            return { nivel: "pendiente", texto: `${nombreDoc} vence en ${dias} ${unidad}` };
        }
        return { nivel: "pendiente", texto: `${nombreDoc} por vencer` };
    }
    return null;
}

function construirAlertasVehiculos(vehiculos) {
    const alertas = [];

    for (const vehiculo of Array.isArray(vehiculos) ? vehiculos : []) {
        if (!vehiculo) continue;
        const datos = vehiculo.datosGenerales || {};
        const doc = vehiculo.documentacion || {};
        const itv = doc.itv || {};
        const seguro = doc.seguro || {};
        const tarjeta = doc.tarjetaVehiculo || {};
        const extras = Array.isArray(vehiculo.documentacionAdicional) ? vehiculo.documentacionAdicional : [];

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

        for (const extra of extras) {
            if (!extra) continue;
            const nombreExtra = extra.nombre || "Documentación adicional";
            const extraInfo = describirAlertaDocumentoVehiculo(nombreExtra, extra);
            if (extraInfo) {
                alertas.push({
                    tipo: extraInfo.nivel,
                    mensaje: extraInfo.nivel === "caducado"
                        ? `Bloqueo: En la unidad ${patente}, ${extraInfo.texto}.`
                        : `Atención: ${extraInfo.texto.charAt(0).toUpperCase() + extraInfo.texto.slice(1)} (${patente}).`
                });
            }
        }

        if (!itv.archivo) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: La unidad ${patente} no tiene archivo de ITV/VTV cargado.`
            });
        }
        if (!seguro.archivo) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: La unidad ${patente} no tiene archivo de seguro cargado.`
            });
        }
        if (!tarjeta.archivo) {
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

//=============================ZONA DE DOCUMENTACION GUARDADA==============================
function actualizarCombosVehiculos() {
    rellenarCombos(
        "#vehiculos-documentacion, .js-combo-vehiculos",
        vehiculosCargados,
        (v) => (v.datosGenerales ? v.datosGenerales.marcaModelo : ""),
        "Todos los vehículos",
        "todos"
    );

    rellenarCombos(
        "#patentes-documentacion, .js-combo-patentes",
        vehiculosCargados,
        (v) => (v.datosGenerales ? v.datosGenerales.patente : ""),
        "Todas las patentes",
        "todos"
    );
}

function construirDocumentacionVehiculos(vehiculos) {
    const items = [];
    for (const v of Array.isArray(vehiculos) ? vehiculos : []) {
        if (!v) continue;
        const datos = v.datosGenerales || {};
        const doc = v.documentacion || {};
        const extras = Array.isArray(v.documentacionAdicional) ? v.documentacionAdicional : [];
        const vehiculoId = String(v.id != null ? v.id : "");
        const marcaModelo = datos.marcaModelo || "";
        const patente = datos.patente || "";

        const fijos = [
            { nombre: "ITV/VTV", datos: doc.itv },
            { nombre: "Seguro", datos: doc.seguro },
            { nombre: "Tarjeta verde/azul", datos: doc.tarjetaVehiculo }
        ];

        for (const f of fijos) {
            if (!f.datos || !f.datos.archivo) continue;
            items.push({ vehiculoId, marcaModelo, patente, nombre: f.nombre, archivo: f.datos.archivo });
        }

        for (const extra of extras) {
            if (!extra || !extra.archivo) continue;
            items.push({ vehiculoId, marcaModelo, patente, nombre: extra.nombre || "Documentación adicional", archivo: extra.archivo });
        }
    }
    return items;
}

function actualizarDocumentacionVehiculos() {
    const comboVehiculo = document.getElementById("vehiculos-documentacion");
    const comboPatente = document.getElementById("patentes-documentacion");
    const vehiculoSel = comboVehiculo ? comboVehiculo.value : "todos";
    const patenteSel = comboPatente ? comboPatente.value : "todos";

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
    const comboVehiculo = document.getElementById("vehiculos-documentacion");
    const comboPatente = document.getElementById("patentes-documentacion");

    if (comboVehiculo) {
        comboVehiculo.addEventListener("change", actualizarDocumentacionVehiculos);
    }
    if (comboPatente) {
        comboPatente.addEventListener("change", actualizarDocumentacionVehiculos);
    }
}

function refrescarVistasVehiculos() {
    documentacionVehiculos = construirDocumentacionVehiculos(vehiculosCargados);
    actualizarCombosVehiculos();
    actualizarTablaVehiculos();
    actualizarDocumentacionVehiculos();
    actualizarAlertasVehiculos();
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionVehiculos();
    inicializarAccionesVehiculos();
    inicializarBuscadorYFiltrosVehiculos();
    inicializarFiltrosDocumentacionVehiculos();

    vehiculosCargados = await cargarDatosVehiculos();

    inicializarFormularioVehiculo({
        claveStorage: CLAVE_VEHICULOS,
        alGuardar: (listaActualizada) => {
            vehiculosCargados = extraerListaVehiculos(listaActualizada);
            refrescarVistasVehiculos();
            alternarSecciones("ver-vehiculos", seccionesVehiculos);
        },
    });

    refrescarVistasVehiculos();
});
