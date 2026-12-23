//====================IMPORTACIONES==============================
import { guardarEnAlmacenamiento, leerGuardado } from "./almacenamientoLocal.js";
import { rellenarCombos } from "./rellenarCombos.js";
import { normalizarTexto, esOpcionTodos } from "./texto.js";

//======================VARIABLES=====================================
const CLAVE_OBRAS_SOCIALES = "obrasSociales";
const CLAVE_DOCUMENTACION_PROPIA = "documentacionPropia";

let idClienteEnEdicion = null;
let obrasSocialesReferencia = [];
let claveGuardadoReferencia = "clientes";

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

function desactivarRequiredFormulario(formulario) {
    if (!formulario) return;
    const campos = formulario.querySelectorAll("input, select, textarea");
    for (let i = 0; i < campos.length; i++) {
        campos[i].required = false;
        campos[i].removeAttribute("required");
    }
}

//==================================VALIDACIONES========================================
function limpiarDigitos(valor) {
    return String(valor || "").replace(/\D/g, "");
}

function validacionDatos(listaClientes, datosPersonales, obraSocial, idEdicion) {
    const dniNuevo = limpiarDigitos(datosPersonales && datosPersonales.dni);
    const cuilNuevo = limpiarDigitos(datosPersonales && datosPersonales.cuil);
    const cudNuevo = normalizarTexto((obraSocial && obraSocial.numeroCud) || "");
    const afiliadoNuevo = normalizarTexto((obraSocial && obraSocial.numeroAfiliado) || "");
    const obraNueva = normalizarTexto((obraSocial && obraSocial.nombre) || "");

    if (!dniNuevo) {
        return "Ingresá el DNI del cliente.";
    }

    for (let i = 0; i < listaClientes.length; i++) {
        const cliente = listaClientes[i] || {};
        if (idEdicion !== null && String(cliente.id) === String(idEdicion)) {
            continue;
        }

        const personalExistente = cliente.datosPersonales || {};
        const obraExistente = cliente.obraSocial || {};

        const dniExistente = limpiarDigitos(personalExistente.dni);
        if (dniExistente && dniExistente === dniNuevo) {
            return "Ya existe un cliente con ese DNI.";
        }

        const cuilExistente = limpiarDigitos(personalExistente.cuil || cliente.cuil);
        if (cuilNuevo && cuilExistente && cuilExistente === cuilNuevo) {
            return "Ya existe un cliente con ese CUIL.";
        }

        const cudExistente = normalizarTexto(obraExistente.numeroCud || obraExistente.cud || cliente.numeroCud || "");
        if (cudNuevo && cudExistente && cudExistente === cudNuevo) {
            return "Ya existe un cliente con ese número de CUD.";
        }

        const afiliadoExistente = normalizarTexto(obraExistente.numeroAfiliado || "");
        const nombreObraExistente = normalizarTexto(obraExistente.nombre || "");
        if (afiliadoNuevo && afiliadoExistente && afiliadoExistente === afiliadoNuevo) {
            if (!obraNueva || !nombreObraExistente || obraNueva === nombreObraExistente) {
                return "Ya existe un cliente con ese número de afiliado en esa obra social.";
            }
        }
    }

    return null;
}

//==================================OBRAS SOCIALES Y DOCUMENTACIÓN========================================
function obtenerListaAlmacenada(clave, propiedadLista) {
    const datos = leerGuardado(clave);
    if (Array.isArray(datos)) {
        return datos;
    }
    if (datos && Array.isArray(datos[propiedadLista])) {
        return datos[propiedadLista];
    }
    return [];
}

function obtenerObrasSociales() {
    const listaGuardada = obtenerListaAlmacenada(CLAVE_OBRAS_SOCIALES, "obrasSociales");
    if (Array.isArray(listaGuardada) && listaGuardada.length > 0) {
        obrasSocialesReferencia = listaGuardada;
        return listaGuardada;
    }
    return obrasSocialesReferencia;
}

function obtenerNombreObraSocial(obraSocial) {
    if (!obraSocial) {
        return "";
    }
    if (obraSocial.datosGenerales && obraSocial.datosGenerales.nombre) {
        return obraSocial.datosGenerales.nombre;
    }
    return obraSocial.nombre || "";
}

function buscarObraSocialPorNombre(nombreObraSocial) {
    const nombreBuscado = normalizarTexto(nombreObraSocial);
    if (!nombreBuscado) return null;

    const obrasSociales = obtenerObrasSociales();
    for (const obraSocial of obrasSociales) {
        if (normalizarTexto(obtenerNombreObraSocial(obraSocial)) === nombreBuscado) {
            return obraSocial;
        }
    }
    return null;
}

function buscarDocumentacionPropia(idBuscado, nombreDocumentacion) {
    const listaDocumentos = obtenerListaAlmacenada(CLAVE_DOCUMENTACION_PROPIA, "documentacionPropia");
    const nombreBuscado = normalizarTexto(nombreDocumentacion);

    for (const documento of listaDocumentos) {
        if (!documento) continue;
        const coincideId = idBuscado !== null && String(documento.id) === String(idBuscado);
        const coincideNombre = nombreBuscado && normalizarTexto(documento.nombreDocumentacion) === nombreBuscado;
        if (coincideId || coincideNombre) return documento;
    }
    return null;
}

function buscarDocumentoPrevio(documentosPrevios, idBuscado, nombreDocumentacion) {
    if (!Array.isArray(documentosPrevios)) return null;
    const nombreBuscado = normalizarTexto(nombreDocumentacion);

    for (const documento of documentosPrevios) {
        if (!documento) continue;
        const coincideId = idBuscado !== null && String(documento.documentacionPredeterminadaId) === String(idBuscado);
        const coincideNombre = nombreBuscado && normalizarTexto(documento.nombreDocumentacion) === nombreBuscado;
        if (coincideId || coincideNombre) return documento;
    }
    return null;
}

function prepararContenedorDocumentacionObraSocial() {
    const { contenedorDocumentacion } = obtenerElementosFormularioCliente();
    if (!contenedorDocumentacion) return null;

    contenedorDocumentacion.hidden = false;

    const hijos = contenedorDocumentacion.querySelectorAll(":scope > .titulo-documentacion, :scope > .campos-formulario");
    for (const nodo of hijos) {
        if (nodo.id === "documentacion-especifica-obra-social") continue;
        if (nodo.classList.contains("titulo-documentacion") && normalizarTexto(nodo.textContent).includes("obra social")) {
            nodo.hidden = true;
            const siguiente = nodo.nextElementSibling;
            if (siguiente && siguiente.classList.contains("campos-formulario")) {
                siguiente.hidden = true;
            }
        }
    }

    let contenedor = document.getElementById("documentacion-especifica-obra-social");
    if (!contenedor) {
        contenedor = document.createElement("div");
        contenedor.id = "documentacion-especifica-obra-social";
        contenedorDocumentacion.appendChild(contenedor);
    }
    contenedor.hidden = false;
    return contenedor;
}

function agregarDocumentoALista(
    listaDocumentos,
    grupo,
    nombreDocumentacion,
    idPredeterminada,
    archivoObraSocial,
    documentacionPropia,
    documentoPrevio,
    docIdObraSocial,
    esPlanillaVacia
) {
    let archivoElegido = null;
    if (documentoPrevio && documentoPrevio.archivo) {
        archivoElegido = documentoPrevio.archivo;
    } else if (archivoObraSocial) {
        archivoElegido = archivoObraSocial;
    } else if (documentacionPropia && documentacionPropia.archivo) {
        archivoElegido = documentacionPropia.archivo;
    }

    listaDocumentos.push({
        grupoDocumentacion: grupo,
        nombreDocumentacion: nombreDocumentacion,
        documentacionPredeterminadaId: idPredeterminada,
        docIdObraSocial: docIdObraSocial || null,
        archivo: archivoElegido,
        esPlanillaVacia: Boolean(esPlanillaVacia && !archivoElegido),
    });
}

function construirDocumentacionDeObraSocial(obraSocial, documentosPrevios) {
    const requisitos = obraSocial && obraSocial.documentacionRequerida;
    if (!requisitos) return [];

    const listaDocumentos = [];

    const planillas = [
        [requisitos.planillaPresupuesto, 1, "Planilla de presupuesto"],
        [requisitos.planillaAsistencia, 2, "Planilla de asistencia"],
    ];

    for (const [planilla, idPred, nombreDefecto] of planillas) {
        if (!planilla || typeof planilla !== "object") continue;
        const docPropia = buscarDocumentacionPropia(idPred, planilla.nombreDocumentacion);
        const nombreDoc = (docPropia && docPropia.nombreDocumentacion) || planilla.nombreDocumentacion || nombreDefecto;
        const previo = buscarDocumentoPrevio(documentosPrevios, idPred, nombreDoc);
        const estaVacia = !planilla.archivo && !(docPropia && docPropia.archivo);

        agregarDocumentoALista(
            listaDocumentos,
            "Específica para obra social",
            nombreDoc,
            idPred,
            planilla.archivo || null,
            docPropia,
            previo,
            null,
            estaVacia
        );
    }

    const documentosObra = Array.isArray(requisitos.documentos) ? requisitos.documentos : [];
    for (let i = 0; i < documentosObra.length; i++) {
        const doc = documentosObra[i] || {};
        const nombreDoc = doc.nombre || doc.nombreDocumentacion || `Documento ${i + 1}`;
        const previo = buscarDocumentoPrevio(documentosPrevios, null, nombreDoc);
        const yaExiste = listaDocumentos.some(
            (item) => normalizarTexto(item.nombreDocumentacion) === normalizarTexto(nombreDoc)
        );
        if (yaExiste) continue;

        agregarDocumentoALista(
            listaDocumentos,
            "Específica para obra social",
            nombreDoc,
            null,
            doc.archivo || null,
            null,
            previo,
            doc.id || null,
            false
        );
    }

    return listaDocumentos;
}

export function renderizarDocumentacionPorObraSocial(nombreObraSocial, documentosPrevios = []) {
    const contenedor = prepararContenedorDocumentacionObraSocial();
    if (!contenedor) return;

    contenedor.innerHTML = "";
    const nombreLimpio = String(nombreObraSocial || "").trim();

    if (!nombreLimpio || esOpcionTodos(nombreLimpio)) {
        contenedor.hidden = true;
        return;
    }

    contenedor.hidden = false;

    const obraSocial = buscarObraSocialPorNombre(nombreLimpio);
    const titulo = document.createElement("p");
    titulo.className = "titulo-documentacion titulo-doc-obra-social";
    titulo.textContent = obraSocial
        ? `Documentación específica — ${obtenerNombreObraSocial(obraSocial)}`
        : `Documentación específica — ${nombreLimpio}`;
    contenedor.appendChild(titulo);

    const listaDocumentos = construirDocumentacionDeObraSocial(obraSocial, documentosPrevios);
    const grilla = document.createElement("div");
    grilla.className = "campos-formulario";

    if (!obraSocial) {
        grilla.innerHTML = `<p class="subdescripcion-seccion">No se encontró la obra social en el almacenamiento.</p>`;
        contenedor.appendChild(grilla);
        return;
    }

    if (listaDocumentos.length === 0) {
        grilla.innerHTML = `<p class="subdescripcion-seccion">Esta obra social no tiene documentación configurada.</p>`;
        contenedor.appendChild(grilla);
        return;
    }

    for (let i = 0; i < listaDocumentos.length; i++) {
        const documento = listaDocumentos[i];
        const fila = document.createElement("div");
        fila.className = "campo-individual fila-archivo-cliente fila-doc-obra-social";
        fila.dataset.grupo = documento.grupoDocumentacion;
        fila.dataset.nombreDoc = documento.nombreDocumentacion;
        fila.dataset.docIdObraSocial = documento.docIdObraSocial || "";
        fila.dataset.predeterminadaId = documento.documentacionPredeterminadaId !== null
            ? String(documento.documentacionPredeterminadaId)
            : "";
        fila.dataset.archivoActual = documento.archivo || "";

        const idCampo = `doc-obra-social-${i}`;
        const etiqueta = document.createElement("label");
        etiqueta.className = "etiqueta-formulario";
        etiqueta.setAttribute("for", idCampo);
        if (documento.archivo) {
            etiqueta.textContent = `${documento.nombreDocumentacion} (${documento.archivo})`;
        } else if (documento.esPlanillaVacia) {
            etiqueta.textContent = `${documento.nombreDocumentacion} (sin archivo)`;
        } else {
            etiqueta.textContent = documento.nombreDocumentacion;
        }

        const campoArchivo = document.createElement("input");
        campoArchivo.type = "file";
        campoArchivo.id = idCampo;
        campoArchivo.name = "archivo-doc-obra-social";
        campoArchivo.className = "campo-archivo campo-archivo-pildora";
        campoArchivo.accept = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg";
        campoArchivo.required = false;

        fila.appendChild(etiqueta);
        fila.appendChild(campoArchivo);
        grilla.appendChild(fila);
    }

    contenedor.appendChild(grilla);
}

//==================================ARCHIVOS Y EDICIÓN========================================
function leerNombreArchivo(campoArchivo, documentoPrevio) {
    if (campoArchivo && campoArchivo.files && campoArchivo.files[0]) return campoArchivo.files[0].name;
    if (documentoPrevio && documentoPrevio.archivo) return documentoPrevio.archivo;
    if (campoArchivo && campoArchivo.dataset && campoArchivo.dataset.archivoActual) {
        return campoArchivo.dataset.archivoActual;
    }
    return null;
}

function mostrarArchivoGuardadoEnEtiqueta(campoArchivo, nombreDocumentacion, documentosPrevios) {
    if (!campoArchivo) return;

    const documentoPrevio = buscarDocumentoPrevio(documentosPrevios, null, nombreDocumentacion);
    const archivoPrevio = (documentoPrevio && documentoPrevio.archivo) || "";
    campoArchivo.dataset.archivoActual = archivoPrevio;

    const contenedorCampo = campoArchivo.closest(".campo-individual");
    const etiqueta = contenedorCampo ? contenedorCampo.querySelector("label") : null;
    if (!etiqueta) return;

    let marcaArchivo = etiqueta.querySelector(".archivo-guardado-inline");
    if (!marcaArchivo) {
        marcaArchivo = document.createElement("span");
        marcaArchivo.className = "archivo-guardado-inline";
        etiqueta.appendChild(marcaArchivo);
    }
    marcaArchivo.textContent = archivoPrevio ? ` (${archivoPrevio})` : "";
}

function limpiarEstadosArchivosGenerales(elementos) {
    const camposArchivos = [
        elementos.archivoCud,
        elementos.archivoHistoriaClinica,
        elementos.archivoAutorizacionPadres,
        elementos.archivoCertificadoDiscapacidad,
    ];

    for (const campoArchivo of camposArchivos) {
        if (!campoArchivo) continue;
        campoArchivo.dataset.archivoActual = "";
        const contenedorCampo = campoArchivo.closest(".campo-individual");
        const marcaArchivo = contenedorCampo ? contenedorCampo.querySelector(".archivo-guardado-inline") : null;
        if (marcaArchivo) marcaArchivo.textContent = "";
    }
}

function seleccionarOpcionCombo(selector, valorBuscado, valorPorDefecto) {
    if (!selector) return;

    const objetivo = normalizarTexto(valorBuscado || "");
    if (objetivo) {
        for (const opcion of selector.options) {
            if (normalizarTexto(opcion.value) === objetivo || normalizarTexto(opcion.textContent) === objetivo) {
                selector.value = opcion.value;
                return;
            }
        }
    }
    selector.value = valorPorDefecto;
}

function recolectarDocumentacionCompletada(obraSocial, documentosPrevios) {
    const elementos = obtenerElementosFormularioCliente();
    const documentos = [];

    const listaGenerales = [
        ["CUD", elementos.archivoCud],
        ["Historia clínica", elementos.archivoHistoriaClinica],
        ["Autorización de padres", elementos.archivoAutorizacionPadres],
        ["Certificado de discapacidad", elementos.archivoCertificadoDiscapacidad],
    ];

    for (const [nombreDocumentacion, campoArchivo] of listaGenerales) {
        const documentoPrevio = buscarDocumentoPrevio(documentosPrevios, null, nombreDocumentacion);
        documentos.push({
            grupoDocumentacion: "Documentación general",
            nombreDocumentacion: nombreDocumentacion,
            documentacionPredeterminadaId: null,
            archivo: leerNombreArchivo(campoArchivo, documentoPrevio),
        });
    }

    const filasObraSocial = elementos.contenedorDocumentacion
        ? elementos.contenedorDocumentacion.querySelectorAll(".fila-doc-obra-social")
        : [];

    for (const fila of filasObraSocial) {
        const campoArchivo = fila.querySelector('input[type="file"]');
        const idPredeterminada = fila.dataset.predeterminadaId ? Number(fila.dataset.predeterminadaId) : null;
        const nombreDocumentacion = fila.dataset.nombreDoc || "Documento";
        const documentoPrevio = buscarDocumentoPrevio(documentosPrevios, idPredeterminada, nombreDocumentacion);
        const archivoElegido = leerNombreArchivo(campoArchivo, documentoPrevio) || fila.dataset.archivoActual || null;

        documentos.push({
            grupoDocumentacion: fila.dataset.grupo || "Específica para obra social",
            nombreDocumentacion: nombreDocumentacion,
            documentacionPredeterminadaId: idPredeterminada,
            docIdObraSocial: fila.dataset.docIdObraSocial || null,
            archivo: archivoElegido,
        });
    }

    return {
        obraSocialId: (obraSocial && obraSocial.id) ?? null,
        obraSocial: obtenerNombreObraSocial(obraSocial),
        documentos: documentos,
    };
}

function refrescarCombosYDocumentacionCliente() {
    const elementos = obtenerElementosFormularioCliente();
    const obrasSocialesActuales = obtenerObrasSociales();

    const seleccionPrevia = elementos.selectObraSocial ? elementos.selectObraSocial.value : "";
    const seleccionDocPrevia = elementos.selectObraSocialDoc ? elementos.selectObraSocialDoc.value : "todos";

    rellenarCombos("#obraSocialCliente", obrasSocialesActuales, obtenerNombreObraSocial, "Seleccionar obra social", "");
    rellenarCombos("#obras-sociales-completada", obrasSocialesActuales, obtenerNombreObraSocial, "Todas las obras sociales", "todos");

    if (seleccionPrevia) {
        seleccionarOpcionCombo(elementos.selectObraSocial, seleccionPrevia, "");
    }
    if (seleccionDocPrevia) {
        seleccionarOpcionCombo(elementos.selectObraSocialDoc, seleccionDocPrevia, "todos");
    }

    const listaClientes = obtenerListaAlmacenada(claveGuardadoReferencia, "clientes");
    const documentosPrevios = obtenerDocumentosPreviosEnEdicion(listaClientes);
    const obraActiva = (elementos.selectObraSocial && elementos.selectObraSocial.value)
        || (elementos.selectObraSocialDoc && !esOpcionTodos(elementos.selectObraSocialDoc.value)
            ? elementos.selectObraSocialDoc.value
            : "");

    if (obraActiva) {
        renderizarDocumentacionPorObraSocial(obraActiva, documentosPrevios);
    }
}

//==================================ESTADO FORMULARIO========================================
export function limpiarFormularioCliente() {
    const elementos = obtenerElementosFormularioCliente();
    idClienteEnEdicion = null;

    if (elementos.formulario) {
        elementos.formulario.reset();
        desactivarRequiredFormulario(elementos.formulario);
    }
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Agregar nuevo cliente";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Guardar cliente";

    limpiarEstadosArchivosGenerales(elementos);
    renderizarDocumentacionPorObraSocial("");
}

export function cargarClienteEnFormulario(cliente) {
    if (!cliente) return;

    refrescarCombosYDocumentacionCliente();

    const elementos = obtenerElementosFormularioCliente();
    desactivarRequiredFormulario(elementos.formulario);

    const personal = cliente.datosPersonales || {};
    const obraSocial = cliente.obraSocial || {};
    const traslado = cliente.datosTraslado || {};
    const docCompletada = cliente.documentacionCompletada || {};
    const documentosPrevios = Array.isArray(docCompletada.documentos) ? docCompletada.documentos : [];

    idClienteEnEdicion = cliente.id;
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Editar cliente";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Actualizar cliente";

    if (elementos.campoNombre) elementos.campoNombre.value = personal.nombre || "";
    if (elementos.campoApellido) elementos.campoApellido.value = personal.apellido || "";
    if (elementos.campoDni) elementos.campoDni.value = personal.dni || "";
    if (elementos.campoCuil) elementos.campoCuil.value = personal.cuil || cliente.cuil || "";
    if (elementos.campoFechaNacimiento) elementos.campoFechaNacimiento.value = personal.fechaNacimiento || "";
    if (elementos.campoTutor) elementos.campoTutor.value = personal.nombreApellidoTutor || personal.tutor || "";
    if (elementos.campoTelefonoTutor) elementos.campoTelefonoTutor.value = personal.telefonoTutor || "";

    const nombreObraSocial = obraSocial.nombre || docCompletada.obraSocial || "";
    seleccionarOpcionCombo(elementos.selectObraSocial, nombreObraSocial, "");
    seleccionarOpcionCombo(elementos.selectObraSocialDoc, nombreObraSocial, "todos");

    if (elementos.campoNumeroCud) elementos.campoNumeroCud.value = obraSocial.numeroCud || obraSocial.cud || cliente.numeroCud || "";
    if (elementos.campoNumeroAfiliado) elementos.campoNumeroAfiliado.value = obraSocial.numeroAfiliado || "";
    if (elementos.campoVencimientoCud) elementos.campoVencimientoCud.value = obraSocial.fechaVencimientoCud || obraSocial.vencimientoCud || "";

    if (elementos.campoOrigen) elementos.campoOrigen.value = traslado.direccionOrigen || "";
    if (elementos.campoDestino) elementos.campoDestino.value = traslado.direccionDestino || "";
    if (elementos.campoHorarioIda) elementos.campoHorarioIda.value = traslado.horarioIda || "";
    if (elementos.campoHorarioHasta) elementos.campoHorarioHasta.value = traslado.horarioHasta || "";
    seleccionarOpcionCombo(elementos.selectEstadoTraslado, traslado.estadoTraslado || traslado.estado || "Pendiente", "Pendiente");
    if (elementos.campoRequerimientos) elementos.campoRequerimientos.value = traslado.requerimientosEspeciales || "";

    const casillasDias = document.querySelectorAll('#agregar-clientes input[name="diasTraslado[]"]');
    const diasGuardados = Array.isArray(traslado.diasSemana) ? traslado.diasSemana : [];
    for (const casilla of casillasDias) {
        casilla.checked = diasGuardados.some((dia) => normalizarTexto(dia) === normalizarTexto(casilla.value));
    }

    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoCud, "CUD", documentosPrevios);
    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoHistoriaClinica, "Historia clínica", documentosPrevios);
    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoAutorizacionPadres, "Autorización de padres", documentosPrevios);
    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoCertificadoDiscapacidad, "Certificado de discapacidad", documentosPrevios);

    renderizarDocumentacionPorObraSocial(nombreObraSocial, documentosPrevios);
}

export function limpiarSiEraClienteEnEdicion(idRegistro) {
    if (idClienteEnEdicion !== null && String(idClienteEnEdicion) === String(idRegistro)) {
        limpiarFormularioCliente();
    }
}

//==================================LECTURA, EVENTOS Y GUARDADO========================================
function obtenerDiasSeleccionados() {
    const casillasMarcadas = document.querySelectorAll('#agregar-clientes input[name="diasTraslado[]"]:checked');
    const dias = [];
    for (const casilla of casillasMarcadas) {
        dias.push(casilla.value);
    }
    return dias;
}

function obtenerDocumentosPreviosEnEdicion(listaClientes) {
    if (idClienteEnEdicion === null) return [];
    const clienteActual = listaClientes.find((c) => String(c.id) === String(idClienteEnEdicion));
    const docCompletada = clienteActual ? clienteActual.documentacionCompletada : null;
    return docCompletada && Array.isArray(docCompletada.documentos) ? docCompletada.documentos : [];
}

function inicializarEventosObraSocial() {
    const { selectObraSocial, selectObraSocialDoc } = obtenerElementosFormularioCliente();

    const alCambiarCombo = (valor) => {
        if (selectObraSocial && selectObraSocial.value !== valor) {
            seleccionarOpcionCombo(selectObraSocial, valor, "");
        }
        if (selectObraSocialDoc) {
            const destinoDoc = valor || "todos";
            if (selectObraSocialDoc.value !== destinoDoc) {
                seleccionarOpcionCombo(selectObraSocialDoc, destinoDoc, "todos");
            }
        }

        const listaClientes = obtenerListaAlmacenada(claveGuardadoReferencia, "clientes");
        const documentosPrevios = obtenerDocumentosPreviosEnEdicion(listaClientes);
        renderizarDocumentacionPorObraSocial(valor, documentosPrevios);
    };

    if (selectObraSocialDoc) {
        selectObraSocialDoc.addEventListener("change", () => alCambiarCombo(selectObraSocialDoc.value));
    }
    if (selectObraSocial) {
        selectObraSocial.addEventListener("change", () => alCambiarCombo(selectObraSocial.value));
    }

    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("storage", (evento) => {
            if (!evento || evento.key === CLAVE_OBRAS_SOCIALES || evento.key === claveGuardadoReferencia) {
                refrescarCombosYDocumentacionCliente();
            }
        });

        window.addEventListener("almas:documentacion-obra-social-actualizada", () => {
            refrescarCombosYDocumentacionCliente();
        });
    }
}

function inicializarBotonCancelarCliente() {
    const { formulario, botonCancelar } = obtenerElementosFormularioCliente();
    if (!botonCancelar || !formulario) return;
    botonCancelar.addEventListener("click", limpiarFormularioCliente);
}

//==================================INICIALIZACIÓN========================================
export function inicializarFormularioCliente(opciones = {}) {
    claveGuardadoReferencia = opciones.claveGuardado || opciones.claveStorage || "clientes";
    obrasSocialesReferencia = Array.isArray(opciones.obrasSociales) ? opciones.obrasSociales : [];

    const obrasSocialesActuales = obtenerObrasSociales();
    rellenarCombos("#obraSocialCliente", obrasSocialesActuales, obtenerNombreObraSocial, "Seleccionar obra social", "");
    rellenarCombos("#obras-sociales-completada", obrasSocialesActuales, obtenerNombreObraSocial, "Todas las obras sociales", "todos");

    inicializarEventosObraSocial();
    inicializarBotonCancelarCliente();

    const elementos = obtenerElementosFormularioCliente();
    desactivarRequiredFormulario(elementos.formulario);
    const valorInicialDoc = elementos.selectObraSocialDoc ? elementos.selectObraSocialDoc.value : "";
    renderizarDocumentacionPorObraSocial(valorInicialDoc, []);

    if (!elementos.formulario) return;

    elementos.formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const listaClientes = obtenerListaAlmacenada(claveGuardadoReferencia, "clientes");
        const nombreObraSocial = elementos.selectObraSocial ? elementos.selectObraSocial.value : "";
        const obraSocialObj = buscarObraSocialPorNombre(nombreObraSocial);
        const documentosPrevios = obtenerDocumentosPreviosEnEdicion(listaClientes);

        const datosPersonales = {
            nombre: elementos.campoNombre ? elementos.campoNombre.value.trim() : "",
            apellido: elementos.campoApellido ? elementos.campoApellido.value.trim() : "",
            dni: elementos.campoDni ? elementos.campoDni.value.trim() : "",
            cuil: elementos.campoCuil ? elementos.campoCuil.value.trim() : "",
            fechaNacimiento: elementos.campoFechaNacimiento ? elementos.campoFechaNacimiento.value : "",
            nombreApellidoTutor: elementos.campoTutor ? elementos.campoTutor.value.trim() || null : null,
            telefonoTutor: elementos.campoTelefonoTutor ? elementos.campoTelefonoTutor.value.trim() || null : null,
        };

        const obraSocial = {
            obraSocialId: (obraSocialObj && obraSocialObj.id) ?? null,
            nombre: obtenerNombreObraSocial(obraSocialObj) || nombreObraSocial,
            numeroAfiliado: elementos.campoNumeroAfiliado ? elementos.campoNumeroAfiliado.value.trim() : "",
            numeroCud: elementos.campoNumeroCud ? elementos.campoNumeroCud.value.trim() : "",
            fechaVencimientoCud: elementos.campoVencimientoCud ? elementos.campoVencimientoCud.value : "",
        };

        const errorValidacion = validacionDatos(listaClientes, datosPersonales, obraSocial, idClienteEnEdicion);
        if (errorValidacion) {
            alert(errorValidacion);
            return;
        }

        const datosCliente = {
            datosPersonales,
            obraSocial,
            datosTraslado: {
                direccionOrigen: elementos.campoOrigen ? elementos.campoOrigen.value.trim() : "",
                direccionDestino: elementos.campoDestino ? elementos.campoDestino.value.trim() : "",
                horarioIda: elementos.campoHorarioIda ? elementos.campoHorarioIda.value : "",
                horarioHasta: elementos.campoHorarioHasta ? elementos.campoHorarioHasta.value : "",
                estadoTraslado: elementos.selectEstadoTraslado ? elementos.selectEstadoTraslado.value : "Pendiente",
                requerimientosEspeciales: elementos.campoRequerimientos ? elementos.campoRequerimientos.value.trim() || null : null,
                diasSemana: obtenerDiasSeleccionados(),
            },
            documentacionCompletada: recolectarDocumentacionCompletada(obraSocialObj, documentosPrevios),
        };

        let mensajeConfirmacion = "El cliente se agregó correctamente.";
        let nuevaLista;

        if (idClienteEnEdicion !== null) {
            mensajeConfirmacion = "El cliente se actualizó correctamente.";
            nuevaLista = listaClientes.map((cliente) =>
                String(cliente.id) === String(idClienteEnEdicion) ? { ...cliente, ...datosCliente } : cliente
            );
        } else {
            let maxId = 0;
            for (const c of listaClientes) {
                const n = Number(c && c.id) || 0;
                if (n > maxId) maxId = n;
            }
            nuevaLista = [...listaClientes, { id: maxId + 1, ...datosCliente }];
        }

        guardarEnAlmacenamiento(claveGuardadoReferencia, nuevaLista);
        limpiarFormularioCliente();
        alert(mensajeConfirmacion);

        const callbackGuardado = opciones.alGuardar || opciones.alGuardarGuardado;
        if (typeof callbackGuardado === "function") {
            callbackGuardado(nuevaLista);
        }
    });
}
