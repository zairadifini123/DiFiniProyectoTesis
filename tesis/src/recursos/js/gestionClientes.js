//====================IMPORTACIONES==============================
import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, sincronizarJsonConStorage, guardarEnStorage, leerGuardado } from "./modulos/almacenamientoLocal.js";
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
async function cargarDatosClientes() {
    await cargarInicialJson(CLAVE_CLIENTES, URL_CLIENTES, "clientes");
    const clientes = await sincronizarJsonConStorage(CLAVE_CLIENTES, URL_CLIENTES, "clientes");
    if (Array.isArray(clientes)) return clientes;
    if (clientes && Array.isArray(clientes.clientes)) return clientes.clientes;
    return [];
}


//=========================================BUSCADOR========================================
function obtenerCamposCliente(cliente) {
    const datosPersonales = cliente.datosPersonales || {};
    const obraSocialObj = cliente.obraSocial || {};
    return [
        `${datosPersonales.nombre || ""} ${datosPersonales.apellido || ""}`,
        datosPersonales.dni,
        obraSocialObj.nombre
    ];
}

//============================FILTROS========================================
function actualizarTablaClientes() {
    const selectObraSocial = document.getElementById("obras-sociales");
    const selectEstado = document.getElementById("estado-traslado");
    const input = document.getElementById("buscador");

    const obraSeleccionada = selectObraSocial ? selectObraSocial.value : "todos";
    const estadoSeleccionado = selectEstado ? selectEstado.value : "todos";
    const texto = input ? input.value : "";

    const porObra = esOpcionTodos(obraSeleccionada)
        ? clientesCargados
        : filtrarPorCombo(clientesCargados, obraSeleccionada, (c) => c.obraSocial && c.obraSocial.nombre);

    const porEstado = esOpcionTodos(estadoSeleccionado)
        ? porObra
        : filtrarPorCombo(
            porObra,
            estadoSeleccionado,
            (c) => normalizarTexto((c.datosTraslado && (c.datosTraslado.estadoTraslado || c.datosTraslado.estado)) || "")
        );

    const visibles = buscarPorTexto(porEstado, texto, obtenerCamposCliente);

    renderizarTablaClientes(visibles);
}

function inicializarBuscadorYFiltrosClientes() {
    const formulario = document.querySelector(".formulario-buscador");
    const input = document.getElementById("buscador");
    const selectObraSocial = document.getElementById("obras-sociales");
    const selectEstado = document.getElementById("estado-traslado");

    if (formulario) {
        formulario.addEventListener("submit", (evento) => {
            evento.preventDefault();
        });
    }
    if (input) {
        input.addEventListener("input", actualizarTablaClientes);
    }
    if (selectObraSocial) {
        selectObraSocial.addEventListener("change", actualizarTablaClientes);
    }
    if (selectEstado) {
        selectEstado.addEventListener("change", actualizarTablaClientes);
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
        for (let i = 0; i < clientes.length; i++) {
            const cliente = clientes[i] || {};
            const datosPersonales = cliente.datosPersonales || {};
            const datosTraslado = cliente.datosTraslado || {};
            const obraSocialObj = cliente.obraSocial || {};

            const fila = document.createElement("tr");
            fila.className = "filas-datos";
            fila.dataset.id = cliente.id ?? "";

            const nombreCompleto = `${datosPersonales.nombre || ""} ${datosPersonales.apellido || ""}`.trim();
            const dni = datosPersonales.dni || "";
            const obraSocial = obraSocialObj.nombre || "";
            const estado = datosTraslado.estadoTraslado || datosTraslado.estado || "";

            fila.innerHTML = `
                <td class="celda-datos">${nombreCompleto}</td>
                <td class="celda-datos">${dni}</td>
                <td class="celda-datos">${obraSocial}</td>
                <td class="celda-datos">${estado}</td>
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
    for (let i = 0; i < documentos.length; i++) {
        const doc = documentos[i] || {};
        const grupo = doc.grupoDocumentacion || "Documentación general";
        if (normalizarTexto(grupo) !== normalizarTexto(grupoBuscado)) continue;

        const nombreDoc = doc.nombreDocumentacion || "Documento";
        let estadoArchivo = "No cargado";
        if (doc.archivo) {
            estadoArchivo = doc.archivo;
        }
        resultado.push(`  • ${nombreDoc}: ${estadoArchivo}`);
    }
    return resultado;
}

function verCliente(cliente) {
    if (!cliente) return;

    const personal = cliente.datosPersonales || {};
    const obraSocial = cliente.obraSocial || {};
    const traslado = cliente.datosTraslado || {};
    const docCompletada = cliente.documentacionCompletada || {};
    const documentos = Array.isArray(docCompletada.documentos) ? docCompletada.documentos : [];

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
        `  • Obra social: ${obraSocial.nombre || docCompletada.obraSocial || "-"}`,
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
        `[Documentación completada para: ${docCompletada.obraSocial || obraSocial.nombre || "-"}]`,
        "Documentación general"
    ];

    const docsGenerales = formatearDocumentosVerMas(documentos, "Documentación general");
    if (docsGenerales.length > 0) {
        lineas.push(...docsGenerales);
    } else {
        lineas.push("  • Sin registros");
    }

    lineas.push("", "Específica para obra social");
    const docsEspecificos = formatearDocumentosVerMas(documentos, "Específica para obra social");
    if (docsEspecificos.length > 0) {
        lineas.push(...docsEspecificos);
    } else {
        lineas.push("  • Sin registros");
    }

    alert(`DETALLE DEL CLIENTE\n${"=".repeat(32)}\n${lineas.join("\n")}`);
}

function obtenerClienteActualizado(cliente, idRegistro) {
    const guardados = leerGuardado(CLAVE_CLIENTES);
    let lista = clientesCargados;
    if (Array.isArray(guardados)) {
        lista = guardados;
    } else if (guardados && Array.isArray(guardados.clientes)) {
        lista = guardados.clientes;
    }

    if (idRegistro !== undefined && idRegistro !== null) {
        for (let i = 0; i < lista.length; i++) {
            if (String(lista[i].id) === String(idRegistro)) {
                return lista[i];
            }
        }
    }
    return cliente;
}

function editarCliente(cliente, idRegistro) {
    const objetivo = obtenerClienteActualizado(cliente, idRegistro);
    if (!objetivo) return;

    const obtenerNombre = (os) => (os && os.datosGenerales && os.datosGenerales.nombre) || (os && os.nombre) || "";
    const selectOs = document.getElementById("obraSocialCliente");
    const selectOsDoc = document.getElementById("obras-sociales-completada");
    if (obrasSocialesCargadas.length > 0 && selectOs && selectOs.options.length <= 1) {
        rellenarCombos("#obraSocialCliente", obrasSocialesCargadas, obtenerNombre, "Seleccionar obra social", "");
    }
    if (obrasSocialesCargadas.length > 0 && selectOsDoc && selectOsDoc.options.length <= 1) {
        rellenarCombos("#obras-sociales-completada", obrasSocialesCargadas, obtenerNombre, "Todas las obras sociales", "todos");
    }

    alternarSecciones("agregar-clientes", seccionesClientes);
    cargarClienteEnFormulario(objetivo);
}

function eliminarCliente(cliente, idRegistro) {
    if (!cliente) return;

    const personal = cliente.datosPersonales || {};
    const nombreCompleto = `${personal.nombre || ""} ${personal.apellido || ""}`.trim() || "este cliente";
    const confirmado = confirm(
        `¿Estás seguro de que deseás eliminar a "${nombreCompleto}"?\nEsta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    limpiarSiEraClienteEnEdicion(idRegistro);

    clientesCargados = clientesCargados.filter((c) => String(c.id) !== String(idRegistro));
    guardarEnStorage(CLAVE_CLIENTES, clientesCargados);
    refrescarVistasClientes();
}

function inicializarAccionesClientes() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_CLIENTES,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                clientesCargados = listaActualizada;
            } else {
                const guardados = leerGuardado(CLAVE_CLIENTES) || [];
                clientesCargados = Array.isArray(guardados) ? guardados : (guardados.clientes || []);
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
        const personal = cliente && cliente.datosPersonales ? cliente.datosPersonales : {};
        const obraSocialNombre = (cliente && cliente.obraSocial && cliente.obraSocial.nombre)
            || (cliente && cliente.documentacionCompletada && cliente.documentacionCompletada.obraSocial)
            || "";
        const nombreCompleto = `${personal.nombre || ""} ${personal.apellido || ""}`.trim() || "Sin nombre";

        const documentos = cliente && cliente.documentacionCompletada && Array.isArray(cliente.documentacionCompletada.documentos)
            ? cliente.documentacionCompletada.documentos
            : [];
        const tieneDocumentacionCompleta = Boolean(cliente && cliente.documentacionCompletada && cliente.documentacionCompletada.completa);

        if (documentos.length === 0 && !tieneDocumentacionCompleta) {
            alertas.push({
                tipo: "pendiente",
                mensaje: `Atención: ${nombreCompleto} no tiene documentación cargada${obraSocialNombre ? ` para ${obraSocialNombre}` : ""}.`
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
    const lista = await sincronizarJsonConStorage(CLAVE_OBRAS_SOCIALES, URL_OBRAS_SOCIALES, CLAVE_OBRAS_SOCIALES);
    if (Array.isArray(lista)) return lista;
    if (lista && Array.isArray(lista.obrasSociales)) return lista.obrasSociales;

    const respaldo = leerGuardado(CLAVE_OBRAS_SOCIALES);
    if (Array.isArray(respaldo)) return respaldo;
    if (respaldo && Array.isArray(respaldo.obrasSociales)) return respaldo.obrasSociales;
    return [];
}

function actualizarComboClientes() {
    rellenarCombos(
        "#clientes",
        clientesCargados,
        (c) => `${(c.datosPersonales && c.datosPersonales.nombre) || ""} ${(c.datosPersonales && c.datosPersonales.apellido) || ""}`.trim(),
        "Todos los clientes",
        "todas"
    );
}

async function actualizarCombosObrasSociales() {
    const obras = await cargarObrasSociales();
    obrasSocialesCargadas = obras;
    const obtenerNombre = (os) => (os && os.datosGenerales && os.datosGenerales.nombre) || (os && os.nombre) || "";

    rellenarCombos(".js-combo-obras-sociales", obras, obtenerNombre, "Todas las obras sociales", "todos");
    rellenarCombos("#obraSocialCliente", obras, obtenerNombre, "Seleccionar obra social", "");
}

function construirDocumentacionClientes(clientes) {
    const items = [];

    for (const cliente of clientes) {
        const personal = (cliente && cliente.datosPersonales) || {};
        const clienteId = String((cliente && cliente.id) ?? "");
        const clienteNombre = `${personal.nombre || ""} ${personal.apellido || ""}`.trim();
        const obraSocial = (cliente && cliente.obraSocial && cliente.obraSocial.nombre)
            || (cliente && cliente.documentacionCompletada && cliente.documentacionCompletada.obraSocial)
            || "";
        const documentos = (cliente && cliente.documentacionCompletada && cliente.documentacionCompletada.documentos) || [];

        for (const doc of documentos) {
            if (!doc || !doc.archivo) continue;

            items.push({
                clienteId,
                clienteNombre,
                obraSocial,
                grupoDocumentacion: doc.grupoDocumentacion || "",
                nombreDocumentacion: doc.nombreDocumentacion || "",
                archivo: doc.archivo
            });
        }
    }

    return items;
}

function obtenerCamposDocumentacionClientes(item) {
    return [
        item.clienteNombre,
        item.obraSocial,
        item.grupoDocumentacion,
        item.nombreDocumentacion,
        item.archivo
    ];
}

function actualizarDocumentacionClientes() {
    const elObra = document.getElementById("obras-sociales-documentacion");
    const elCliente = document.getElementById("clientes");
    const elBuscador = document.getElementById("buscador-documentacion");

    const obraSeleccionada = elObra ? elObra.value : "todos";
    const clienteSeleccionado = elCliente ? elCliente.value : "todas";
    const textoBuscado = elBuscador ? elBuscador.value : "";

    const porObra = esOpcionTodos(obraSeleccionada)
        ? documentacionClientes
        : filtrarPorCombo(documentacionClientes, obraSeleccionada, (item) => item.obraSocial);

    const porCliente = esOpcionTodos(clienteSeleccionado)
        ? porObra
        : filtrarPorCombo(porObra, clienteSeleccionado, (item) => item.clienteNombre);

    const visibles = buscarPorTexto(porCliente, textoBuscado, obtenerCamposDocumentacionClientes);
    renderizarListaDocumentacion(
        "documentacion-guardada",
        visibles,
        (item) => `${item.nombreDocumentacion} - ${item.clienteNombre}`
    );
}

function inicializarFiltrosDocumentacion() {
    const selectObra = document.getElementById("obras-sociales-documentacion");
    const selectCliente = document.getElementById("clientes");
    const inputBuscador = document.getElementById("buscador-documentacion");

    if (selectObra) selectObra.addEventListener("change", actualizarDocumentacionClientes);
    if (selectCliente) selectCliente.addEventListener("change", actualizarDocumentacionClientes);
    if (inputBuscador) inputBuscador.addEventListener("input", actualizarDocumentacionClientes);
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
            clientesCargados = listaActualizada;
            refrescarVistasClientes();
            alternarSecciones("ver-clientes", seccionesClientes);
        },
    });

    refrescarVistasClientes();
});

