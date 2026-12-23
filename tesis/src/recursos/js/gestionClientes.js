//====================IMPORTACIONES==============================
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConAlmacenamiento, guardarEnAlmacenamiento, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_CLIENTES, URL_OBRAS_SOCIALES } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { buscarPorTexto, filtrarPorCombo } from "./modulos/buscadorYFiltros.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./modulos/texto.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { renderizarListaDocumentacion } from "./modulos/documentacionGuardada.js";
import { renderizarAlertasEstado } from "./modulos/alertasEstado.js";
import {
    inicializarFormularioCliente,
    cargarClienteEnFormulario,
    limpiarFormularioCliente,
    limpiarSiEraClienteEnEdicion,
} from "./modulos/formularioClientes.js";

//======================VARIABLES=====================================
const seccionesClientes = ["ver-clientes", "agregar-clientes"];
const CLAVE_CLIENTES = "clientes";
const CLAVE_OBRAS_SOCIALES = "obrasSociales";
let clientesCargados = [];
let obrasSocialesCargadas = [];
let documentacionClientes = [];

//=============================NAVEGACION====================================
function inicializarNavegacionClientes() {
    alternarSecciones("ver-clientes", seccionesClientes);

    const botonAgregar = document.getElementById("btn-agregar-cliente");
    const vinculoVolver = document.querySelector('#agregar-clientes [data-seccion="ver-clientes"]');

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            limpiarFormularioCliente();
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-clientes", seccionesClientes);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            limpiarFormularioCliente();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-clientes", seccionesClientes);
        });
    }
}

//====================================CARGA DE DATOS============================
function extraerLista(datos, propiedad) {
    if (Array.isArray(datos)) {
        return datos.filter((item) => item && typeof item === "object");
    }
    if (datos && Array.isArray(datos[propiedad])) {
        return datos[propiedad].filter((item) => item && typeof item === "object");
    }
    return [];
}

async function cargarDatosClientes() {
    await cargarInicialJson(CLAVE_CLIENTES, URL_CLIENTES, "clientes");
    const clientes = await sincronizarJsonConAlmacenamiento(CLAVE_CLIENTES, URL_CLIENTES, "clientes");
    const lista = extraerLista(clientes, "clientes");
    if (lista.length > 0) return lista;
    return extraerLista(leerGuardado(CLAVE_CLIENTES), "clientes");
}

//=========================================BUSCADOR========================================
function obtenerCamposCliente(cliente) {
    const datosPersonales = cliente.datosPersonales || {};
    const obraSocial = cliente.obraSocial || {};
    return [
        `${datosPersonales.nombre || ""} ${datosPersonales.apellido || ""}`,
        datosPersonales.dni,
        obraSocial.nombre
    ];
}

//============================FILTROS========================================
function actualizarTablaClientes() {
    const desplegableObraSocial = document.getElementById("obras-sociales");
    const desplegableEstado = document.getElementById("estado-traslado");
    const campoBuscador = document.getElementById("buscador");

    const obraSocialSeleccionada = desplegableObraSocial ? desplegableObraSocial.value : "todos";
    const estadoSeleccionado = desplegableEstado ? desplegableEstado.value : "todos";
    const textoBuscado = campoBuscador ? campoBuscador.value : "";

    const porObraSocial = esOpcionTodos(obraSocialSeleccionada)
        ? clientesCargados
        : filtrarPorCombo(clientesCargados, obraSocialSeleccionada, (cliente) => cliente.obraSocial && cliente.obraSocial.nombre);

    const porEstado = esOpcionTodos(estadoSeleccionado)
        ? porObraSocial
        : filtrarPorCombo(
            porObraSocial,
            estadoSeleccionado,
            (cliente) => normalizarTexto((cliente.datosTraslado && (cliente.datosTraslado.estadoTraslado || cliente.datosTraslado.estado)) || "")
        );

    const visibles = buscarPorTexto(porEstado, textoBuscado, obtenerCamposCliente);

    renderizarTablaClientes(visibles);
}

function inicializarBuscadorYFiltrosClientes() {
    const formulario = document.querySelector(".formulario-buscador");
    const campoBuscador = document.getElementById("buscador");
    const desplegableObraSocial = document.getElementById("obras-sociales");
    const desplegableEstado = document.getElementById("estado-traslado");

    if (formulario) {
        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
        });
    }
    if (campoBuscador) {
        campoBuscador.addEventListener("input", actualizarTablaClientes);
    }
    if (desplegableObraSocial) {
        desplegableObraSocial.addEventListener("change", actualizarTablaClientes);
    }
    if (desplegableEstado) {
        desplegableEstado.addEventListener("change", actualizarTablaClientes);
    }
}

//==================================ZONA DE LA TABLA========================================
function renderizarTablaClientes(clientes) {
    const cuerpoTabla = document.querySelector(".cuerpo-tabla");
    const etiquetaCantidad = document.querySelector(".etiqueta-cantidad");

    if (!cuerpoTabla || !Array.isArray(clientes)) return;

    cuerpoTabla.innerHTML = "";

    if (clientes.length === 0) {
        renderizarFilaVaciaTabla(cuerpoTabla, 5, "No se encontraron clientes con los filtros seleccionados.");
    } else {
        for (const cliente of clientes) {
            if (!cliente) continue;
            const datosPersonales = cliente.datosPersonales || {};
            const datosTraslado = cliente.datosTraslado || {};
            const obraSocial = cliente.obraSocial || {};

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = cliente.id != null ? String(cliente.id) : "";

            const nombreCompleto = `${datosPersonales.nombre || ""} ${datosPersonales.apellido || ""}`.trim();
            const dni = datosPersonales.dni || "";
            const nombreObraSocial = obraSocial.nombre || "";
            const estado = datosTraslado.estadoTraslado || datosTraslado.estado || "";

            fila.innerHTML = `
                <td class="celda-datos">${nombreCompleto}</td>
                <td class="celda-datos">${dni}</td>
                <td class="celda-datos">${nombreObraSocial}</td>
                <td class="celda-datos">${renderizarEtiquetaEstado(estado)}</td>
            `;

            fila.appendChild(crearCeldaAccionesComun(cliente.id, "idCliente"));
            cuerpoTabla.appendChild(fila);
        }
    }

    if (etiquetaCantidad) {
        etiquetaCantidad.textContent = `Mostrando ${clientes.length} de ${clientesCargados.length} clientes`;
    }
}

//========================ACCIONES DE LA TABLA======================================
function formatearDocumentosVerMas(documentos, grupoBuscado) {
    const resultado = [];
    for (const documento of documentos) {
        if (!documento) continue;
        const grupo = documento.grupoDocumentacion || "Documentación general";
        if (normalizarTexto(grupo) !== normalizarTexto(grupoBuscado)) continue;

        const nombreDocumento = documento.nombreDocumentacion || "Documento";
        const estadoArchivo = documento.archivo || "No cargado";
        resultado.push(`  • ${nombreDocumento}: ${estadoArchivo}`);
    }
    return resultado;
}

function verCliente(cliente) {
    if (!cliente) return;

    const personal = cliente.datosPersonales || {};
    const obraSocial = cliente.obraSocial || {};
    const traslado = cliente.datosTraslado || {};
    const documentacionCompletada = cliente.documentacionCompletada || {};
    const documentos = Array.isArray(documentacionCompletada.documentos) ? documentacionCompletada.documentos : [];

    const nombreCompleto = `${personal.nombre || ""} ${personal.apellido || ""}`.trim() || "-";
    const diasSemana = Array.isArray(traslado.diasSemana) && traslado.diasSemana.length > 0
        ? traslado.diasSemana.join(", ")
        : "-";
    const horario = (traslado.horarioIda || traslado.horarioHasta)
        ? `${traslado.horarioIda || "-"} a ${traslado.horarioHasta || "-"}`
        : "-";

    const lineas = [
        `Cliente: ${nombreCompleto}`,
        "",
        "[Datos personales]",
        `  • Nombre: ${personal.nombre || "-"}`,
        `  • Apellido: ${personal.apellido || "-"}`,
        `  • DNI: ${personal.dni || "-"}`,
        `  • CUIL: ${personal.cuil || cliente.cuil || "-"}`,
        `  • Fecha de nacimiento: ${personal.fechaNacimiento || "-"}`,
        `  • Nombre y apellido tutor: ${personal.nombreApellidoTutor || personal.tutor || "-"}`,
        `  • Teléfono tutor: ${personal.telefonoTutor || "-"}`,
        "",
        "[Obra social]",
        `  • Obra social: ${obraSocial.nombre || documentacionCompletada.obraSocial || "-"}`,
        `  • Número afiliado: ${obraSocial.numeroAfiliado || "-"}`,
        `  • Número CUD: ${obraSocial.numeroCud || obraSocial.cud || cliente.numeroCud || "-"}`,
        `  • Fecha de vencimiento de CUD: ${obraSocial.fechaVencimientoCud || obraSocial.vencimientoCud || "-"}`,
        "",
        "[Datos de traslado]",
        `  • Dirección origen: ${traslado.direccionOrigen || "-"}`,
        `  • Dirección destino: ${traslado.direccionDestino || "-"}`,
        `  • Horario ida / hasta: ${horario}`,
        `  • Estado traslado: ${traslado.estadoTraslado || traslado.estado || "-"}`,
        `  • Requerimientos especiales de traslado: ${traslado.requerimientosEspeciales || "Ninguno"}`,
        `  • Días de la semana: ${diasSemana}`,
        "",
        `[Documentación completada para: ${documentacionCompletada.obraSocial || obraSocial.nombre || "-"}]`,
        "Documentación general"
    ];

    const documentosGenerales = formatearDocumentosVerMas(documentos, "Documentación general");
    lineas.push(...(documentosGenerales.length > 0 ? documentosGenerales : ["  • Sin registros"]));

    lineas.push("", "Específica para obra social");
    const documentosEspecificos = formatearDocumentosVerMas(documentos, "Específica para obra social");
    lineas.push(...(documentosEspecificos.length > 0 ? documentosEspecificos : ["  • Sin registros"]));

    alert(`DETALLE DEL CLIENTE\n${"=".repeat(32)}\n${lineas.join("\n")}`);
}

function obtenerClienteActualizado(cliente, idRegistro) {
    const lista = extraerLista(leerGuardado(CLAVE_CLIENTES), "clientes");
    const fuente = lista.length > 0 ? lista : clientesCargados;

    if (idRegistro !== undefined && idRegistro !== null) {
        const encontrado = fuente.find((registro) => String(registro.id) === String(idRegistro));
        if (encontrado) return encontrado;
    }
    return cliente;
}

function editarCliente(cliente, idRegistro) {
    const clienteObjetivo = obtenerClienteActualizado(cliente, idRegistro);
    if (!clienteObjetivo) return;

    const obtenerNombre = (obraSocial) => (obraSocial && obraSocial.datosGenerales && obraSocial.datosGenerales.nombre) || (obraSocial && obraSocial.nombre) || "";
    const desplegableObraSocial = document.getElementById("obraSocialCliente");
    const desplegableObraSocialDoc = document.getElementById("obras-sociales-completada");
    if (obrasSocialesCargadas.length > 0 && desplegableObraSocial && desplegableObraSocial.options.length <= 1) {
        rellenarCombos("#obraSocialCliente", obrasSocialesCargadas, obtenerNombre, "Seleccionar obra social", "");
    }
    if (obrasSocialesCargadas.length > 0 && desplegableObraSocialDoc && desplegableObraSocialDoc.options.length <= 1) {
        rellenarCombos("#obras-sociales-completada", obrasSocialesCargadas, obtenerNombre, "Todas las obras sociales", "todos");
    }

    alternarSecciones("agregar-clientes", seccionesClientes);
    cargarClienteEnFormulario(clienteObjetivo);
}

function eliminarCliente(cliente, idRegistro) {
    const idObjetivo = idRegistro !== undefined && idRegistro !== null && idRegistro !== ""
        ? idRegistro
        : (cliente && cliente.id);
    if (idObjetivo === undefined || idObjetivo === null || idObjetivo === "") return;

    const objetivo = obtenerClienteActualizado(cliente, idObjetivo);
    const personal = (objetivo && objetivo.datosPersonales) || {};
    const nombreCompleto = `${personal.nombre || ""} ${personal.apellido || ""}`.trim() || "este cliente";
    const confirmado = confirm(
        `¿Estás seguro de que deseás eliminar a "${nombreCompleto}"?\nEsta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    limpiarSiEraClienteEnEdicion(idObjetivo);

    clientesCargados = clientesCargados.filter((registro) => String(registro.id) !== String(idObjetivo));
    guardarEnAlmacenamiento(CLAVE_CLIENTES, clientesCargados);
    refrescarVistasClientes();
}

function inicializarAccionesClientes() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_CLIENTES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                clientesCargados = extraerLista(listaActualizada, "clientes");
            } else {
                clientesCargados = extraerLista(leerGuardado(CLAVE_CLIENTES), "clientes");
            }
            refrescarVistasClientes();
        },
        alVer: verCliente,
        alEditar: editarCliente,
        alEliminar: eliminarCliente
    });
}

//==========================ALERTAS Y NOTIFICACIONES==========================================
function construirAlertasClientes(clientes) {
    const alertas = [];

    for (const cliente of Array.isArray(clientes) ? clientes : []) {
        if (!cliente) continue;
        const personal = cliente.datosPersonales || {};
        const nombreObraSocial = (cliente.obraSocial && cliente.obraSocial.nombre)
            || (cliente.documentacionCompletada && cliente.documentacionCompletada.obraSocial)
            || "";
        const nombreCompleto = `${personal.nombre || ""} ${personal.apellido || ""}`.trim() || "Sin nombre";

        const documentos = cliente.documentacionCompletada && Array.isArray(cliente.documentacionCompletada.documentos)
            ? cliente.documentacionCompletada.documentos
            : [];
        const tieneDocumentacionCompleta = Boolean(cliente.documentacionCompletada && cliente.documentacionCompletada.completa);

        if (documentos.length === 0 && !tieneDocumentacionCompleta) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: ${nombreCompleto} no tiene documentación cargada${nombreObraSocial ? ` para ${nombreObraSocial}` : ""}.`
            });
        }
    }

    return alertas;
}

function actualizarAlertasClientes() {
    renderizarAlertasEstado("alertas-estado", construirAlertasClientes(clientesCargados));
}

//=============================ZONA DE DOCUMENTACION GUARDADA==============================
async function cargarObrasSociales() {
    await cargarInicialJson(CLAVE_OBRAS_SOCIALES, URL_OBRAS_SOCIALES, CLAVE_OBRAS_SOCIALES);
    const lista = await sincronizarJsonConAlmacenamiento(CLAVE_OBRAS_SOCIALES, URL_OBRAS_SOCIALES, CLAVE_OBRAS_SOCIALES);
    const normalizada = extraerLista(lista, "obrasSociales");
    if (normalizada.length > 0) return normalizada;
    return extraerLista(leerGuardado(CLAVE_OBRAS_SOCIALES), "obrasSociales");
}

function actualizarComboClientes() {
    rellenarCombos(
        "#clientes",
        clientesCargados,
        (cliente) => `${(cliente.datosPersonales && cliente.datosPersonales.nombre) || ""} ${(cliente.datosPersonales && cliente.datosPersonales.apellido) || ""}`.trim(),
        "Todos los clientes",
        "todas"
    );
}

async function actualizarCombosObrasSociales() {
    const obrasSociales = await cargarObrasSociales();
    obrasSocialesCargadas = obrasSociales;
    const obtenerNombre = (obraSocial) => (obraSocial && obraSocial.datosGenerales && obraSocial.datosGenerales.nombre) || (obraSocial && obraSocial.nombre) || "";

    rellenarCombos(".js-combo-obras-sociales", obrasSociales, obtenerNombre, "Todas las obras sociales", "todos");
    rellenarCombos("#obraSocialCliente", obrasSociales, obtenerNombre, "Seleccionar obra social", "");
}

function construirDocumentacionClientes(clientes) {
    const documentosGuardados = [];

    for (const cliente of Array.isArray(clientes) ? clientes : []) {
        if (!cliente) continue;
        const personal = cliente.datosPersonales || {};
        const clienteId = String(cliente.id ?? "");
        const clienteNombre = `${personal.nombre || ""} ${personal.apellido || ""}`.trim();
        const obraSocial = (cliente.obraSocial && cliente.obraSocial.nombre)
            || (cliente.documentacionCompletada && cliente.documentacionCompletada.obraSocial)
            || "";
        const documentos = (cliente.documentacionCompletada && cliente.documentacionCompletada.documentos) || [];

        for (const documento of documentos) {
            if (!documento || !documento.archivo) continue;

            documentosGuardados.push({
                clienteId,
                clienteNombre,
                obraSocial,
                grupoDocumentacion: documento.grupoDocumentacion || "",
                nombreDocumentacion: documento.nombreDocumentacion || "",
                archivo: documento.archivo
            });
        }
    }

    return documentosGuardados;
}

function obtenerCamposDocumentacionClientes(documento) {
    return [
        documento.clienteNombre,
        documento.obraSocial,
        documento.grupoDocumentacion,
        documento.nombreDocumentacion,
        documento.archivo
    ];
}

function actualizarDocumentacionClientes() {
    const desplegableObraSocial = document.getElementById("obras-sociales-documentacion");
    const desplegableCliente = document.getElementById("clientes");
    const campoBuscador = document.getElementById("buscador-documentacion");

    const obraSocialSeleccionada = desplegableObraSocial ? desplegableObraSocial.value : "todos";
    const clienteSeleccionado = desplegableCliente ? desplegableCliente.value : "todas";
    const textoBuscado = campoBuscador ? campoBuscador.value : "";

    const porObraSocial = esOpcionTodos(obraSocialSeleccionada)
        ? documentacionClientes
        : filtrarPorCombo(documentacionClientes, obraSocialSeleccionada, (documento) => documento.obraSocial);

    const porCliente = esOpcionTodos(clienteSeleccionado)
        ? porObraSocial
        : filtrarPorCombo(porObraSocial, clienteSeleccionado, (documento) => documento.clienteNombre);

    const visibles = buscarPorTexto(porCliente, textoBuscado, obtenerCamposDocumentacionClientes);
    renderizarListaDocumentacion(
        "documentacion-guardada",
        visibles,
        (documento) => `${documento.nombreDocumentacion} - ${documento.clienteNombre}`
    );
}

function inicializarFiltrosDocumentacion() {
    const desplegableObraSocial = document.getElementById("obras-sociales-documentacion");
    const desplegableCliente = document.getElementById("clientes");
    const campoBuscador = document.getElementById("buscador-documentacion");

    if (desplegableObraSocial) desplegableObraSocial.addEventListener("change", actualizarDocumentacionClientes);
    if (desplegableCliente) desplegableCliente.addEventListener("change", actualizarDocumentacionClientes);
    if (campoBuscador) campoBuscador.addEventListener("input", actualizarDocumentacionClientes);
}

function refrescarVistasClientes() {
    documentacionClientes = construirDocumentacionClientes(clientesCargados);
    actualizarComboClientes();
    actualizarTablaClientes();
    actualizarDocumentacionClientes();
    actualizarAlertasClientes();
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    inicializarNavegacionClientes();
    inicializarAccionesClientes();
    inicializarBuscadorYFiltrosClientes();
    inicializarFiltrosDocumentacion();

    clientesCargados = await cargarDatosClientes();
    await actualizarCombosObrasSociales();

    inicializarFormularioCliente({
        claveStorage: CLAVE_CLIENTES,
        obrasSociales: obrasSocialesCargadas,
        alGuardar: (listaActualizada) => {
            clientesCargados = extraerLista(listaActualizada, "clientes");
            refrescarVistasClientes();
            alternarSecciones("ver-clientes", seccionesClientes);
        },
    });

    refrescarVistasClientes();
});
