//====================IMPORTACIONES==============================
import { guardarEnStorage, leerGuardado } from "./almacenamientoLocal.js";
import { rellenarCombos } from "./rellenarCombos.js";
import { normalizarTexto } from "./texto.js";

//======================VARIABLES=====================================
const CLAVE_OBRAS_SOCIALES = "obrasSociales";
const CLAVE_DOCUMENTACION_PROPIA = "documentacionPropia";

let idClienteEnEdicion = null;
let obrasSocialesReferencia = [];
let claveStorageReferencia = "clientes";

//=============================ELEMENTOS====================================
export function obtenerElementosFormularioCliente() {
    const seccionFormulario = document.getElementById("agregar-clientes");
    let tituloSeccion = null;
    if (seccionFormulario) {
        tituloSeccion = seccionFormulario.querySelector(".titulo-principal");
    }

    return {
        seccionFormulario: seccionFormulario,
        formulario: document.getElementById("formulario-cliente-completo"),
        tituloSeccion: tituloSeccion,
        campoNombre: document.getElementById("nombreCliente"),
        campoApellido: document.getElementById("apellidoCliente"),
        campoDni: document.getElementById("dniCliente"),
        campoCuil: document.getElementById("cuilCliente"),
        campoFechaNacimiento: document.getElementById("fechaNacimientoCliente"),
        campoTutor: document.getElementById("nombreTutor"),
        campoTelefonoTutor: document.getElementById("telefonoTutor"),
        selectObraSocial: document.getElementById("obraSocialCliente"),
        selectObraSocialDoc: document.getElementById("obras-sociales-completada"),
        campoNumeroCud: document.getElementById("numeroCud"),
        campoNumeroAfiliado: document.getElementById("numeroAfiliado"),
        campoVencimientoCud: document.getElementById("fechaVencimientoCud"),
        campoOrigen: document.getElementById("direccionOrigenCliente"),
        campoDestino: document.getElementById("direccionDestinoCliente"),
        campoHorarioIda: document.getElementById("horarioIda"),
        campoHorarioHasta: document.getElementById("horarioHasta"),
        selectEstadoTraslado: document.getElementById("estadoTrasladoCliente"),
        campoRequerimientos: document.getElementById("requerimientosEspecialesTraslado"),
        contenedorDocumentacion: document.getElementById("documentacion-completada-cliente"),
        archivoCud: document.getElementById("documentacion-cud"),
        archivoHistoriaClinica: document.getElementById("historia-clinica"),
        archivoAutorizacionPadres: document.getElementById("autorizacion-padres"),
        archivoCertificadoDiscapacidad: document.getElementById("certificado-discapacidad"),
        botonGuardar: document.getElementById("boton-guardar-cliente"),
        botonCancelar: document.getElementById("boton-cancelar-cliente"),
    };
}

//Desactiva el required cuando se pone editar desde la tabla 
function desactivarRequiredFormulario(formulario) {
    if (!formulario) return;
    const campos = formulario.querySelectorAll("input, select, textarea");
    for (let i = 0; i < campos.length; i++) {
        campos[i].required = false;
        campos[i].removeAttribute("required");
    }
}

//==================================OBTENER DATOS ANTERIORES========================================
function obtenerListaStorage(clave, subclave) {
    const data = leerGuardado(clave);
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data[subclave])) return data[subclave];
    return [];
}

function obtenerObrasSocialesActuales() {
    const desdeStorage = obtenerListaStorage(CLAVE_OBRAS_SOCIALES, "obrasSociales");
    if (desdeStorage.length > 0) {
        obrasSocialesReferencia = desdeStorage;
    }
    return obrasSocialesReferencia;
}

function obtenerNombreObraSocial(os) {
    if (!os) return "";
    if (os.datosGenerales && os.datosGenerales.nombre) return os.datosGenerales.nombre;
    if (os.nombre) return os.nombre;
    return "";
}

function buscarObraSocialPorNombre(nombreObra) {
    const buscado = normalizarTexto(nombreObra);
    if (!buscado) return null;

    const obras = obtenerObrasSocialesActuales();
    for (let i = 0; i < obras.length; i++) {
        if (normalizarTexto(obtenerNombreObraSocial(obras[i])) === buscado) {
            return obras[i];
        }
    }
    return null;
}

function buscarDocPropia(predeterminadaId, nombreDoc) {
    const docsPropios = obtenerListaStorage(CLAVE_DOCUMENTACION_PROPIA, "documentacionPropia");
    if (docsPropios.length === 0) return null;

    for (let i = 0; i < docsPropios.length; i++) {
        if (predeterminadaId !== null && String(docsPropios[i].id) === String(predeterminadaId)) {
            return docsPropios[i];
        }
        if (nombreDoc && normalizarTexto(docsPropios[i].nombreDocumentacion) === normalizarTexto(nombreDoc)) {
            return docsPropios[i];
        }
    }
    return null;
}

function buscarDocumentoPrevio(documentosPrevios, predeterminadaId, nombreDoc) {
    if (!Array.isArray(documentosPrevios)) return null;

    for (let i = 0; i < documentosPrevios.length; i++) {
        const doc = documentosPrevios[i];
        if (predeterminadaId !== null && String(doc.documentacionPredeterminadaId) === String(predeterminadaId)) {
            return doc;
        }
        if (nombreDoc && normalizarTexto(doc.nombreDocumentacion) === normalizarTexto(nombreDoc)) {
            return doc;
        }
    }
    return null;
}

function obtenerContenedorEspecifico() {
    const { contenedorDocumentacion } = obtenerElementosFormularioCliente();
    if (!contenedorDocumentacion) return null;

    let contenedor = document.getElementById("documentacion-especifica-obra-social");
    if (!contenedor) {
        contenedor = document.createElement("div");
        contenedor.id = "documentacion-especifica-obra-social";
        contenedorDocumentacion.appendChild(contenedor);
    }

    const titulos = contenedorDocumentacion.querySelectorAll(":scope > .titulo-documentacion");
    for (let i = 0; i < titulos.length; i++) {
        if (normalizarTexto(titulos[i].textContent).includes("especifica para obra social")) {
            titulos[i].hidden = true;
            if (titulos[i].nextElementSibling && titulos[i].nextElementSibling.classList.contains("campos-formulario")) {
                titulos[i].nextElementSibling.hidden = true;
            }
        }
    }
    return contenedor;
}

function agregarRequisito(items, grupo, nombreDoc, predId, archivoDoc, docPropia, previo) {
    let archivo = null;
    if (previo && previo.archivo) {
        archivo = previo.archivo;
    } else if (archivoDoc) {
        archivo = archivoDoc;
    } else if (docPropia && docPropia.archivo) {
        archivo = docPropia.archivo;
    }

    items.push({
        grupoDocumentacion: grupo,
        nombreDocumentacion: nombreDoc,
        documentacionPredeterminadaId: predId,
        archivo: archivo,
    });
}

function construirRequisitosObraSocial(obraSocial, documentosPrevios) {
    const req = obraSocial ? obraSocial.documentacionRequerida : null;
    if (!req || !req.existeDocumentacion) return [];

    const items = [];
    const docs = Array.isArray(req.documentos) ? req.documentos : [];

    for (let i = 0; i < docs.length; i++) {
        const doc = docs[i];
        let nombreDoc = "Documento " + (i + 1);
        if (doc && doc.nombre) {
            nombreDoc = doc.nombre;
        } else if (doc && doc.nombreDocumentacion) {
            nombreDoc = doc.nombreDocumentacion;
        }
        const previo = buscarDocumentoPrevio(documentosPrevios, null, nombreDoc);
        agregarRequisito(items, "Específica para obra social", nombreDoc, null, doc ? doc.archivo : null, null, previo);
    }

    if (req.planillaPresupuesto) {
        const docPropia = buscarDocPropia(1, req.planillaPresupuesto.nombreDocumentacion);
        let nombre = "Planilla de presupuesto predeterminada";
        if (docPropia && docPropia.nombreDocumentacion) {
            nombre = docPropia.nombreDocumentacion;
        } else if (req.planillaPresupuesto.nombreDocumentacion) {
            nombre = req.planillaPresupuesto.nombreDocumentacion;
        }
        const previo = buscarDocumentoPrevio(documentosPrevios, 1, nombre);
        agregarRequisito(items, "Específica para obra social", nombre, 1, req.planillaPresupuesto.archivo, docPropia, previo);
    }

    if (req.planillaAsistencia) {
        const docPropia = buscarDocPropia(2, req.planillaAsistencia.nombreDocumentacion);
        let nombre = "Planilla de asistencia predeterminada";
        if (docPropia && docPropia.nombreDocumentacion) {
            nombre = docPropia.nombreDocumentacion;
        } else if (req.planillaAsistencia.nombreDocumentacion) {
            nombre = req.planillaAsistencia.nombreDocumentacion;
        }
        const previo = buscarDocumentoPrevio(documentosPrevios, 2, nombre);
        agregarRequisito(items, "Específica para obra social", nombre, 2, req.planillaAsistencia.archivo, docPropia, previo);
    }

    return items;
}

export function renderizarDocumentacionPorObraSocial(nombreObra, documentosPrevios) {
    const bloque = obtenerContenedorEspecifico();
    if (!bloque) return;

    bloque.innerHTML = "";
    const valor = String(nombreObra || "").trim();
    if (!valor || normalizarTexto(valor) === "todos") {
        bloque.hidden = true;
        return;
    }

    bloque.hidden = false;

    const titulo = document.createElement("p");
    titulo.className = "titulo-documentacion";
    titulo.textContent = "Específica para obra social";
    bloque.appendChild(titulo);

    const obraSocial = buscarObraSocialPorNombre(valor);
    const requisitos = construirRequisitosObraSocial(obraSocial, documentosPrevios || []);

    const grilla = document.createElement("div");
    grilla.className = "campos-formulario";

    if (requisitos.length === 0) {
        const aviso = document.createElement("p");
        aviso.className = "subdescripcion-seccion";
        aviso.textContent = "Esta obra social no tiene documentación específica cargada.";
        grilla.appendChild(aviso);
        bloque.appendChild(grilla);
        return;
    }

    for (let i = 0; i < requisitos.length; i++) {
        const item = requisitos[i];
        const fila = document.createElement("div");
        fila.className = "campo-individual fila-archivo-cliente fila-doc-obra-social";
        fila.dataset.grupo = item.grupoDocumentacion;
        fila.dataset.nombreDoc = item.nombreDocumentacion;
        if (item.documentacionPredeterminadaId !== null) {
            fila.dataset.predeterminadaId = String(item.documentacionPredeterminadaId);
        } else {
            fila.dataset.predeterminadaId = "";
        }
        fila.dataset.archivoActual = item.archivo || "";

        const inputId = "doc-obra-social-" + i;
        const label = document.createElement("label");
        label.className = "etiqueta-formulario";
        label.setAttribute("for", inputId);
        label.textContent = item.nombreDocumentacion;

        const inputArchivo = document.createElement("input");
        inputArchivo.type = "file";
        inputArchivo.id = inputId;
        inputArchivo.name = "archivo-doc-obra-social";
        inputArchivo.className = "campo-archivo campo-archivo-pildora";
        inputArchivo.accept = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg";
        inputArchivo.required = false;

        fila.appendChild(label);
        fila.appendChild(inputArchivo);
        grilla.appendChild(fila);
    }

    bloque.appendChild(grilla);
}

function leerNombreArchivo(input, previo) {
    if (input && input.files && input.files[0]) return input.files[0].name;
    if (previo && previo.archivo) return previo.archivo;
    if (input && input.dataset && input.dataset.archivoActual) return input.dataset.archivoActual;
    return null;
}

function pintarEstadoArchivoGeneral(input, nombreDoc, docsPrevios) {
    if (!input) return;
    const previo = buscarDocumentoPrevio(docsPrevios, null, nombreDoc);
    let archivoPrevio = "";
    if (previo && previo.archivo) {
        archivoPrevio = previo.archivo;
    }
    input.dataset.archivoActual = archivoPrevio;

    const contenedor = input.closest(".campo-individual");
    if (!contenedor) return;
    const label = contenedor.querySelector("label");
    if (!label) return;

    let badge = label.querySelector(".archivo-guardado-inline");
    if (!badge) {
        badge = document.createElement("span");
        badge.className = "archivo-guardado-inline";
        label.appendChild(badge);
    }

    if (archivoPrevio) {
        badge.textContent = " (" + archivoPrevio + ")";
    } else {
        badge.textContent = "";
    }
}

function limpiarEstadosArchivosGenerales(el) {
    const inputs = [
        el.archivoCud,
        el.archivoHistoriaClinica,
        el.archivoAutorizacionPadres,
        el.archivoCertificadoDiscapacidad,
    ];
    for (let i = 0; i < inputs.length; i++) {
        const input = inputs[i];
        if (!input) continue;
        input.dataset.archivoActual = "";
        const contenedor = input.closest(".campo-individual");
        if (!contenedor) continue;
        const badge = contenedor.querySelector(".archivo-guardado-inline");
        if (badge) badge.textContent = "";
    }
}

function seleccionarOpcionFlexible(select, valorBuscado, valorPorDefecto) {
    if (!select) return;
    const objetivo = normalizarTexto(valorBuscado || "");

    if (objetivo) {
        for (let i = 0; i < select.options.length; i++) {
            const opcion = select.options[i];
            if (normalizarTexto(opcion.value) === objetivo || normalizarTexto(opcion.textContent) === objetivo) {
                select.value = opcion.value;
                return;
            }
        }
    }
    select.value = valorPorDefecto;
}

function recolectarDocumentacionCompletada(obraSocial, documentosPrevios) {
    const el = obtenerElementosFormularioCliente();
    const generales = [
        ["CUD", el.archivoCud],
        ["Historia clínica", el.archivoHistoriaClinica],
        ["Autorización de padres", el.archivoAutorizacionPadres],
        ["Certificado de discapacidad", el.archivoCertificadoDiscapacidad],
    ];

    const documentos = [];
    for (let i = 0; i < generales.length; i++) {
        const nombreDoc = generales[i][0];
        const input = generales[i][1];
        const previo = buscarDocumentoPrevio(documentosPrevios, null, nombreDoc);
        documentos.push({
            grupoDocumentacion: "Documentación general",
            nombreDocumentacion: nombreDoc,
            documentacionPredeterminadaId: null,
            archivo: leerNombreArchivo(input, previo),
        });
    }

    const filas = el.contenedorDocumentacion
        ? Array.from(el.contenedorDocumentacion.querySelectorAll(".fila-doc-obra-social"))
        : [];

    for (let i = 0; i < filas.length; i++) {
        const fila = filas[i];
        const input = fila.querySelector('input[type="file"]');
        let predId = null;
        if (fila.dataset.predeterminadaId) {
            predId = Number(fila.dataset.predeterminadaId);
        }
        const nombreDoc = fila.dataset.nombreDoc || "Documento";
        const previo = buscarDocumentoPrevio(documentosPrevios, predId, nombreDoc);
        let archivo = leerNombreArchivo(input, previo);
        if (!archivo && fila.dataset.archivoActual) {
            archivo = fila.dataset.archivoActual;
        }

        documentos.push({
            grupoDocumentacion: fila.dataset.grupo || "Específica para obra social",
            nombreDocumentacion: nombreDoc,
            documentacionPredeterminadaId: predId,
            archivo: archivo,
        });
    }

    let obraSocialId = null;
    if (obraSocial && obraSocial.id !== undefined) {
        obraSocialId = obraSocial.id;
    }

    return {
        obraSocialId: obraSocialId,
        obraSocial: obtenerNombreObraSocial(obraSocial),
        documentos: documentos,
    };
}

//==================================ESTADO FORMULARIO========================================
export function limpiarFormularioCliente() {
    const el = obtenerElementosFormularioCliente();
    idClienteEnEdicion = null;
    if (el.formulario) {
        el.formulario.reset();
        desactivarRequiredFormulario(el.formulario);
    }
    if (el.tituloSeccion) el.tituloSeccion.textContent = "Agregar nuevo cliente";
    if (el.botonGuardar) el.botonGuardar.textContent = "Guardar cliente";
    limpiarEstadosArchivosGenerales(el);
    renderizarDocumentacionPorObraSocial("");
}

export function cargarClienteEnFormulario(cliente) {
    if (!cliente) return;
    const el = obtenerElementosFormularioCliente();
    desactivarRequiredFormulario(el.formulario);

    const personal = cliente.datosPersonales || {};
    const obra = cliente.obraSocial || {};
    const traslado = cliente.datosTraslado || {};
    let docsPrevios = [];
    if (cliente.documentacionCompletada && Array.isArray(cliente.documentacionCompletada.documentos)) {
        docsPrevios = cliente.documentacionCompletada.documentos;
    }

    idClienteEnEdicion = cliente.id;
    if (el.tituloSeccion) el.tituloSeccion.textContent = "Editar cliente";
    if (el.botonGuardar) el.botonGuardar.textContent = "Actualizar cliente";

    if (el.campoNombre) el.campoNombre.value = personal.nombre || "";
    if (el.campoApellido) el.campoApellido.value = personal.apellido || "";
    if (el.campoDni) el.campoDni.value = personal.dni || "";
    if (el.campoCuil) el.campoCuil.value = personal.cuil || cliente.cuil || "";
    if (el.campoFechaNacimiento) el.campoFechaNacimiento.value = personal.fechaNacimiento || "";
    if (el.campoTutor) el.campoTutor.value = personal.nombreApellidoTutor || personal.tutor || "";
    if (el.campoTelefonoTutor) el.campoTelefonoTutor.value = personal.telefonoTutor || "";

    const nombreObra = obra.nombre || (cliente.documentacionCompletada && cliente.documentacionCompletada.obraSocial) || "";
    seleccionarOpcionFlexible(el.selectObraSocial, nombreObra, "");
    seleccionarOpcionFlexible(el.selectObraSocialDoc, nombreObra, "todos");

    if (el.campoNumeroCud) el.campoNumeroCud.value = obra.numeroCud || obra.cud || cliente.numeroCud || "";
    if (el.campoNumeroAfiliado) el.campoNumeroAfiliado.value = obra.numeroAfiliado || "";
    if (el.campoVencimientoCud) el.campoVencimientoCud.value = obra.fechaVencimientoCud || obra.vencimientoCud || "";

    if (el.campoOrigen) el.campoOrigen.value = traslado.direccionOrigen || "";
    if (el.campoDestino) el.campoDestino.value = traslado.direccionDestino || "";
    if (el.campoHorarioIda) el.campoHorarioIda.value = traslado.horarioIda || "";
    if (el.campoHorarioHasta) el.campoHorarioHasta.value = traslado.horarioHasta || "";

    const estadoActual = traslado.estadoTraslado || traslado.estado || "Pendiente";
    seleccionarOpcionFlexible(el.selectEstadoTraslado, estadoActual, "Pendiente");

    if (el.campoRequerimientos) el.campoRequerimientos.value = traslado.requerimientosEspeciales || "";

    const checkboxes = document.querySelectorAll('#agregar-clientes input[name="diasTraslado[]"]');
    const diasGuardados = Array.isArray(traslado.diasSemana) ? traslado.diasSemana : [];
    for (let i = 0; i < checkboxes.length; i++) {
        const cb = checkboxes[i];
        cb.checked = diasGuardados.some((d) => normalizarTexto(d) === normalizarTexto(cb.value));
    }

    pintarEstadoArchivoGeneral(el.archivoCud, "CUD", docsPrevios);
    pintarEstadoArchivoGeneral(el.archivoHistoriaClinica, "Historia clínica", docsPrevios);
    pintarEstadoArchivoGeneral(el.archivoAutorizacionPadres, "Autorización de padres", docsPrevios);
    pintarEstadoArchivoGeneral(el.archivoCertificadoDiscapacidad, "Certificado de discapacidad", docsPrevios);

    renderizarDocumentacionPorObraSocial(nombreObra, docsPrevios);
}

export function limpiarSiEraClienteEnEdicion(idRegistro) {
    if (idClienteEnEdicion !== null && String(idClienteEnEdicion) === String(idRegistro)) {
        limpiarFormularioCliente();
    }
}

//==================================LECTURA Y GUARDADO========================================
function obtenerDiasSeleccionados() {
    const checks = document.querySelectorAll('#agregar-clientes input[name="diasTraslado[]"]:checked');
    const dias = [];
    for (let i = 0; i < checks.length; i++) {
        dias.push(checks[i].value);
    }
    return dias;
}

function inicializarEventosObraSocial() {
    const { selectObraSocial, selectObraSocialDoc } = obtenerElementosFormularioCliente();

    const alCambiarCombo = (valor) => {
        if (selectObraSocial && selectObraSocial.value !== valor) {
            seleccionarOpcionFlexible(selectObraSocial, valor, "");
        }
        if (selectObraSocialDoc) {
            const destinoDoc = valor ? valor : "todos";
            if (selectObraSocialDoc.value !== destinoDoc) {
                seleccionarOpcionFlexible(selectObraSocialDoc, destinoDoc, "todos");
            }
        }

        let docsPrevios = [];
        if (idClienteEnEdicion !== null) {
            const lista = obtenerListaStorage(claveStorageReferencia, "clientes");
            for (let i = 0; i < lista.length; i++) {
                if (String(lista[i].id) === String(idClienteEnEdicion)) {
                    if (lista[i].documentacionCompletada && Array.isArray(lista[i].documentacionCompletada.documentos)) {
                        docsPrevios = lista[i].documentacionCompletada.documentos;
                    }
                    break;
                }
            }
        }
        renderizarDocumentacionPorObraSocial(valor, docsPrevios);
    };

    if (selectObraSocialDoc) {
        selectObraSocialDoc.addEventListener("change", () => alCambiarCombo(selectObraSocialDoc.value));
    }
    if (selectObraSocial) {
        selectObraSocial.addEventListener("change", () => alCambiarCombo(selectObraSocial.value));
    }
}

function inicializarBotonCancelarCliente() {
    const { formulario, botonCancelar } = obtenerElementosFormularioCliente();
    if (!botonCancelar || !formulario) return;
    botonCancelar.addEventListener("click", limpiarFormularioCliente);
}

//==================================INICIALIZACIÓN========================================
export function inicializarFormularioCliente(opciones) {
    const config = opciones || {};
    claveStorageReferencia = config.claveStorage || "clientes";
    obrasSocialesReferencia = Array.isArray(config.obrasSociales) ? config.obrasSociales : [];
    const alGuardar = config.alGuardar;

    const obrasActuales = obtenerObrasSocialesActuales();
    rellenarCombos("#obraSocialCliente", obrasActuales, obtenerNombreObraSocial, "Seleccionar obra social", "");
    rellenarCombos("#obras-sociales-completada", obrasActuales, obtenerNombreObraSocial, "Todas las obras sociales", "todos");

    inicializarEventosObraSocial();
    inicializarBotonCancelarCliente();

    const el = obtenerElementosFormularioCliente();
    desactivarRequiredFormulario(el.formulario);

    let valorInicial = "";
    if (el.selectObraSocialDoc) {
        valorInicial = el.selectObraSocialDoc.value;
    }
    renderizarDocumentacionPorObraSocial(valorInicial, []);

    if (!el.formulario) return;

    el.formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const lista = obtenerListaStorage(claveStorageReferencia, "clientes");
        let nombreObra = "";
        if (el.selectObraSocial) {
            nombreObra = el.selectObraSocial.value;
        }
        const obraSocialObj = buscarObraSocialPorNombre(nombreObra);

        let tutorValor = null;
        if (el.campoTutor && el.campoTutor.value.trim()) {
            tutorValor = el.campoTutor.value.trim();
        }
        let telTutorValor = null;
        if (el.campoTelefonoTutor && el.campoTelefonoTutor.value.trim()) {
            telTutorValor = el.campoTelefonoTutor.value.trim();
        }

        const datosPersonales = {
            nombre: el.campoNombre ? el.campoNombre.value.trim() : "",
            apellido: el.campoApellido ? el.campoApellido.value.trim() : "",
            dni: el.campoDni ? el.campoDni.value.trim() : "",
            cuil: el.campoCuil ? el.campoCuil.value.trim() : "",
            fechaNacimiento: el.campoFechaNacimiento ? el.campoFechaNacimiento.value : "",
            nombreApellidoTutor: tutorValor,
            telefonoTutor: telTutorValor,
        };

        let obraSocialId = null;
        if (obraSocialObj && obraSocialObj.id !== undefined) {
            obraSocialId = obraSocialObj.id;
        }
        let nombreObraFinal = nombreObra;
        if (obtenerNombreObraSocial(obraSocialObj)) {
            nombreObraFinal = obtenerNombreObraSocial(obraSocialObj);
        }

        const obraSocial = {
            obraSocialId: obraSocialId,
            nombre: nombreObraFinal,
            numeroAfiliado: el.campoNumeroAfiliado ? el.campoNumeroAfiliado.value.trim() : "",
            numeroCud: el.campoNumeroCud ? el.campoNumeroCud.value.trim() : "",
            fechaVencimientoCud: el.campoVencimientoCud ? el.campoVencimientoCud.value : "",
        };

        let estadoTrasladoValor = "Pendiente";
        if (el.selectEstadoTraslado && el.selectEstadoTraslado.value) {
            estadoTrasladoValor = el.selectEstadoTraslado.value;
        }
        let requerimientosValor = null;
        if (el.campoRequerimientos && el.campoRequerimientos.value.trim()) {
            requerimientosValor = el.campoRequerimientos.value.trim();
        }

        const datosTraslado = {
            direccionOrigen: el.campoOrigen ? el.campoOrigen.value.trim() : "",
            direccionDestino: el.campoDestino ? el.campoDestino.value.trim() : "",
            horarioIda: el.campoHorarioIda ? el.campoHorarioIda.value : "",
            horarioHasta: el.campoHorarioHasta ? el.campoHorarioHasta.value : "",
            estadoTraslado: estadoTrasladoValor,
            requerimientosEspeciales: requerimientosValor,
            diasSemana: obtenerDiasSeleccionados(),
        };

        let mensajeConfirmacion = "El cliente se agregó correctamente.";
        let nuevaLista;
        if (idClienteEnEdicion !== null) {
            mensajeConfirmacion = "El cliente se actualizó correctamente.";
            let docsPrevios = [];
            for (let i = 0; i < lista.length; i++) {
                if (String(lista[i].id) === String(idClienteEnEdicion)) {
                    if (lista[i].documentacionCompletada && Array.isArray(lista[i].documentacionCompletada.documentos)) {
                        docsPrevios = lista[i].documentacionCompletada.documentos;
                    }
                    break;
                }
            }
            const documentacionCompletada = recolectarDocumentacionCompletada(obraSocialObj, docsPrevios);

            nuevaLista = lista.map((item) => {
                if (String(item.id) !== String(idClienteEnEdicion)) return item;
                return {
                    ...item,
                    datosPersonales: datosPersonales,
                    obraSocial: obraSocial,
                    datosTraslado: datosTraslado,
                    documentacionCompletada: documentacionCompletada,
                };
            });
        } else {
            const documentacionCompletada = recolectarDocumentacionCompletada(obraSocialObj, []);
            let maxId = 0;
            for (let i = 0; i < lista.length; i++) {
                const n = Number(lista[i].id) || 0;
                if (n > maxId) maxId = n;
            }

            nuevaLista = lista.concat([{
                id: maxId + 1,
                datosPersonales: datosPersonales,
                obraSocial: obraSocial,
                datosTraslado: datosTraslado,
                documentacionCompletada: documentacionCompletada,
            }]);
        }

        guardarEnStorage(claveStorageReferencia, nuevaLista);
        limpiarFormularioCliente();
        alert(mensajeConfirmacion);

        if (typeof alGuardar === "function") {
            alGuardar(nuevaLista);
        }
    });
}
