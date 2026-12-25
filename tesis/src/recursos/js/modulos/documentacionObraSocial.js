import { normalizarTexto, esOpcionTodos } from "./texto.js";
import { obtenerListaAlmacenada } from "./almacenamientoLocal.js";
import { buscarDocumentoPrevio, leerNombreArchivo } from "./archivosFormulario.js";

const CLAVE_OBRAS_SOCIALES = "obrasSociales";
const CLAVE_DOCUMENTACION_PROPIA = "documentacionPropia";

// Obtiene obras sociales desde el almacenamiento o usa la lista de respaldo
export function obtenerObrasSocialesDisponibles(obrasSocialesReferencia = []) {
    const listaGuardada = obtenerListaAlmacenada(CLAVE_OBRAS_SOCIALES, "obrasSociales");
    if (listaGuardada.length > 0) {
        return listaGuardada;
    }
    return Array.isArray(obrasSocialesReferencia) ? obrasSocialesReferencia : [];
}

// Devuelve el nombre de la obra social respetando ambos formatos
export function obtenerNombreObraSocial(obraSocial) {
    if (!obraSocial) return "";
    if (obraSocial.datosGenerales && obraSocial.datosGenerales.nombre) {
        return obraSocial.datosGenerales.nombre;
    }
    return obraSocial.nombre || "";
}

// Busca una obra social por nombre normalizado
export function buscarObraSocialPorNombre(nombreObraSocial, obrasSocialesReferencia = []) {
    const nombreBuscado = normalizarTexto(nombreObraSocial);
    if (!nombreBuscado) return null;

    const obrasSociales = obtenerObrasSocialesDisponibles(obrasSocialesReferencia);
    for (let i = 0; i < obrasSociales.length; i++) {
        const obraSocial = obrasSociales[i];
        if (normalizarTexto(obtenerNombreObraSocial(obraSocial)) === nombreBuscado) {
            return obraSocial;
        }
    }
    return null;
}

// Busca una planilla predeterminada de la empresa
export function buscarDocumentacionPropia(idBuscado, nombreDocumentacion) {
    const listaDocumentos = obtenerListaAlmacenada(CLAVE_DOCUMENTACION_PROPIA, "documentacionPropia");
    const nombreBuscado = normalizarTexto(nombreDocumentacion);

    for (let i = 0; i < listaDocumentos.length; i++) {
        const documento = listaDocumentos[i];
        if (!documento) continue;
        const coincideId = idBuscado !== null && String(documento.id) === String(idBuscado);
        const coincideNombre = nombreBuscado && normalizarTexto(documento.nombreDocumentacion) === nombreBuscado;
        if (coincideId || coincideNombre) {
            return documento;
        }
    }
    return null;
}

function agregarDocumentoALista(
    listaDocumentos,
    grupo,
    nombreDocumentacion,
    idPredeterminada,
    archivoObraSocial,
    documentacionPropia,
    documentoPrevio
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
        archivo: archivoElegido,
    });
}

// Arma la lista combinada de documentos requeridos por la obra social
export function construirDocumentacionDeObraSocial(obraSocial, documentosPrevios) {
    const requisitos = obraSocial && obraSocial.documentacionRequerida;
    if (!requisitos || !requisitos.existeDocumentacion) return [];

    const listaDocumentos = [];
    const documentosObra = Array.isArray(requisitos.documentos) ? requisitos.documentos : [];

    for (let i = 0; i < documentosObra.length; i++) {
        const documento = documentosObra[i] || {};
        const nombreDoc = documento.nombre || documento.nombreDocumentacion || `Documento ${i + 1}`;
        const previo = buscarDocumentoPrevio(documentosPrevios, null, nombreDoc, normalizarTexto);
        agregarDocumentoALista(
            listaDocumentos,
            "Específica para obra social",
            nombreDoc,
            null,
            documento.archivo || null,
            null,
            previo
        );
    }

    const planillas = [
        [requisitos.planillaPresupuesto, 1, "Planilla de presupuesto predeterminada"],
        [requisitos.planillaAsistencia, 2, "Planilla de asistencia predeterminada"],
    ];

    for (let i = 0; i < planillas.length; i++) {
        const planilla = planillas[i][0];
        const idPred = planillas[i][1];
        const nombreDefecto = planillas[i][2];
        if (!planilla) continue;

        const docPropia = buscarDocumentacionPropia(idPred, planilla.nombreDocumentacion);
        const nombreDoc = (docPropia && docPropia.nombreDocumentacion) || planilla.nombreDocumentacion || nombreDefecto;
        const previo = buscarDocumentoPrevio(documentosPrevios, idPred, nombreDoc, normalizarTexto);
        agregarDocumentoALista(
            listaDocumentos,
            "Específica para obra social",
            nombreDoc,
            idPred,
            planilla.archivo,
            docPropia,
            previo
        );
    }

    return listaDocumentos;
}

function prepararContenedorDocumentacionObraSocial(contenedorDocumentacion) {
    if (!contenedorDocumentacion) return null;

    const titulos = contenedorDocumentacion.querySelectorAll(":scope > .titulo-documentacion");
    for (let i = 0; i < titulos.length; i++) {
        const titulo = titulos[i];
        if (normalizarTexto(titulo.textContent).includes("especifica para obra social")) {
            titulo.hidden = true;
            const formularioHermano = titulo.nextElementSibling;
            if (formularioHermano && formularioHermano.classList.contains("campos-formulario")) {
                formularioHermano.hidden = true;
            }
        }
    }

    let contenedor = document.getElementById("documentacion-especifica-obra-social");
    if (!contenedor) {
        contenedor = document.createElement("div");
        contenedor.id = "documentacion-especifica-obra-social";
        contenedorDocumentacion.appendChild(contenedor);
    }
    return contenedor;
}

// Renderiza los campos de archivo dinámicos de la obra social seleccionada
export function renderizarDocumentacionPorObraSocial(
    contenedorDocumentacion,
    nombreObraSocial,
    documentosPrevios = [],
    obrasSocialesReferencia = []
) {
    const contenedor = prepararContenedorDocumentacionObraSocial(contenedorDocumentacion);
    if (!contenedor) return;

    contenedor.innerHTML = "";
    const nombreLimpio = String(nombreObraSocial || "").trim();

    if (!nombreLimpio || esOpcionTodos(nombreLimpio)) {
        contenedor.hidden = true;
        return;
    }

    contenedor.hidden = false;

    const titulo = document.createElement("p");
    titulo.className = "titulo-documentacion";
    titulo.textContent = "Específica para obra social";
    contenedor.appendChild(titulo);

    const obraSocial = buscarObraSocialPorNombre(nombreLimpio, obrasSocialesReferencia);
    const listaDocumentos = construirDocumentacionDeObraSocial(obraSocial, documentosPrevios);

    const grilla = document.createElement("div");
    grilla.className = "campos-formulario";

    if (listaDocumentos.length === 0) {
        grilla.innerHTML = `<p class="subdescripcion-seccion">Esta obra social no tiene documentación específica cargada.</p>`;
        contenedor.appendChild(grilla);
        return;
    }

    for (let i = 0; i < listaDocumentos.length; i++) {
        const documento = listaDocumentos[i];
        const fila = document.createElement("div");
        fila.className = "campo-individual fila-archivo-cliente fila-doc-obra-social";
        fila.dataset.grupo = documento.grupoDocumentacion;
        fila.dataset.nombreDoc = documento.nombreDocumentacion;
        fila.dataset.predeterminadaId = documento.documentacionPredeterminadaId !== null
            ? String(documento.documentacionPredeterminadaId)
            : "";
        fila.dataset.archivoActual = documento.archivo || "";

        const idCampo = `doc-obra-social-${i}`;
        const etiqueta = document.createElement("label");
        etiqueta.className = "etiqueta-formulario";
        etiqueta.setAttribute("for", idCampo);
        etiqueta.textContent = documento.nombreDocumentacion;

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

// Recolecta filas dinámicas renderizadas para una obra social
export function recolectarFilasDocumentacionObraSocial(contenedorDocumentacion, documentosPrevios = []) {
    const documentos = [];
    if (!contenedorDocumentacion) return documentos;

    const filasObraSocial = contenedorDocumentacion.querySelectorAll(".fila-doc-obra-social");
    for (let i = 0; i < filasObraSocial.length; i++) {
        const fila = filasObraSocial[i];
        const campoArchivo = fila.querySelector('input[type="file"]');
        const idPredeterminada = fila.dataset.predeterminadaId ? Number(fila.dataset.predeterminadaId) : null;
        const nombreDocumentacion = fila.dataset.nombreDoc || "Documento";
        const documentoPrevio = buscarDocumentoPrevio(documentosPrevios, idPredeterminada, nombreDocumentacion, normalizarTexto);
        const archivoElegido = leerNombreArchivo(campoArchivo, documentoPrevio) || fila.dataset.archivoActual || null;

        documentos.push({
            grupoDocumentacion: fila.dataset.grupo || "Específica para obra social",
            nombreDocumentacion: nombreDocumentacion,
            documentacionPredeterminadaId: idPredeterminada,
            archivo: archivoElegido,
        });
    }

    return documentos;
}
