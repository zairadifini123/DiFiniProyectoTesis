//====================IMPORTACIONES==============================
import { guardarEnAlmacenamiento, leerGuardado } from "./almacenamientoLocal.js";
import { normalizarTexto } from "./texto.js";

//======================VARIABLES=====================================
let idObraSocialEnEdicion = null;
let claveGuardadoReferencia = "obrasSociales";
let plantillaDocumentoRequerido = null;

const CLAVES_DOCUMENTACION_PROPIA = [
    "documentacionPropia",
    "documentacionEmpresa",
    "datosDocumentacionPropia",
];

//=============================ELEMENTOS====================================
export function obtenerElementosFormularioObraSocial() {
    const seccionFormulario = document.getElementById("agregar-obra-social");
    let tituloSeccion = null;
    if (seccionFormulario) {
        tituloSeccion = seccionFormulario.querySelector(".titulo-principal");
    }

    let formulario = document.getElementById("formulario-obra-social-completo");
    if (!formulario && seccionFormulario) {
        formulario = seccionFormulario.querySelector("form");
    }

    const listaDocumentosRequeridos = document.getElementById("lista-documentos-requeridos");
    const seccionDocumentacion = document.getElementById("seccion-si-hay-documentacion");
    const camposPaginaWeb = document.getElementById("campos-pagina-web");
    const camposCorreoElectronico = document.getElementById("campos-correo-electronico");

    const tipoFichaPresupuesto = document.getElementById("tipo-ficha-presupuesto");
    const nombrePresupuesto = document.getElementById("nombre-documentacion-presupuesto");
    const archivoPresupuesto = document.getElementById("archivo-documentacion-presupuesto");

    const tipoFichaAsistencia = document.getElementById("tipo-ficha-asistencia");
    const nombreAsistencia = document.getElementById("nombre-documentacion-asistencia");
    const archivoAsistencia = document.getElementById("archivo-documentacion-asistencia");

    let botonGuardar = document.getElementById("boton-confirmar-agregar-obra-social");
    if (!botonGuardar && formulario) {
        botonGuardar = formulario.querySelector('button[type="submit"]');
    }

    return {
        seccionFormulario: seccionFormulario,
        formulario: formulario,
        tituloSeccion: tituloSeccion,
        campoNombre: document.getElementById("nombreObraSocial"),
        selectEstadoPago: document.getElementById("estado-pago"),
        selectModalidad: document.getElementById("modalidad"),
        selectEstadoActividad: document.getElementById("estado-actividad"),
        campoNombreReferencia: document.getElementById("nombre-referencia"),
        campoEnlaceObraSocial: document.getElementById("enlace-obra-social"),
        campoCorreoElectronico: document.getElementById("correo-electronico"),
        camposPaginaWeb: camposPaginaWeb,
        camposCorreoElectronico: camposCorreoElectronico,
        seccionDocumentacion: seccionDocumentacion,
        listaDocumentosRequeridos: listaDocumentosRequeridos,
        botonAgregarDoc: document.getElementById("boton-agregar-documentacion-requerida"),
        tipoFichaPresupuesto: tipoFichaPresupuesto,
        nombrePresupuesto: nombrePresupuesto,
        archivoPresupuesto: archivoPresupuesto,
        contenedorNombrePresupuesto: nombrePresupuesto ? nombrePresupuesto.closest(".campo-individual") : null,
        contenedorArchivoPresupuesto: archivoPresupuesto ? archivoPresupuesto.closest(".campo-individual") : null,
        tipoFichaAsistencia: tipoFichaAsistencia,
        nombreAsistencia: nombreAsistencia,
        archivoAsistencia: archivoAsistencia,
        contenedorNombreAsistencia: nombreAsistencia ? nombreAsistencia.closest(".campo-individual") : null,
        contenedorArchivoAsistencia: archivoAsistencia ? archivoAsistencia.closest(".campo-individual") : null,
        botonGuardar: botonGuardar,
        botonCancelar: document.getElementById("boton-cancelar"),
    };
}

function desactivarRequiredFormulario(formulario) {
    if (!formulario) return;
    const campos = formulario.querySelectorAll("input, select, textarea");
    for (let i = 0; i < campos.length; i++) {
        if (campos[i].hasAttribute("required")) {
            campos[i].dataset.requiredOriginal = "true";
        }
        campos[i].required = false;
        campos[i].removeAttribute("required");
        campos[i].setCustomValidity("");
    }
}

//==================================VALIDACIONES========================================
function obtenerValorRadio(nombreGrupo) {
    const radios = document.querySelectorAll('#agregar-obra-social input[type="radio"][name="' + nombreGrupo + '"]');
    for (let i = 0; i < radios.length; i++) {
        if (radios[i].checked) {
            return radios[i].value;
        }
    }
    return "";
}

function establecerValorRadio(nombreGrupo, valorBuscado) {
    const radios = document.querySelectorAll('#agregar-obra-social input[type="radio"][name="' + nombreGrupo + '"]');
    const objetivo = normalizarTexto(valorBuscado || "");
    for (let i = 0; i < radios.length; i++) {
        radios[i].checked = normalizarTexto(radios[i].value) === objetivo;
    }
}

function obtenerTarjetasDocumentosRequeridos(contenedorLista) {
    if (!contenedorLista) return [];
    return contenedorLista.querySelectorAll(".item-documento-requerido");
}

function esFichaPropiaEmpresa(tipoFicha) {
    const valor = normalizarTexto(tipoFicha || "");
    return valor === "ficha-propia-empresa" || valor.indexOf("propia") !== -1 || valor.indexOf("empresa") !== -1;
}

function validacionDatosObraSocial(listaObras, datosGenerales, canalPresentacion, documentacionRequerida, idEdicion) {
    const esEdicion = idEdicion !== null && idEdicion !== undefined && String(idEdicion) !== "";
    const nombre = normalizarTexto((datosGenerales && datosGenerales.nombre) || "");

    if (!nombre && !esEdicion) {
        return "Ingresá el nombre de la obra social.";
    }

    if (nombre) {
        for (let i = 0; i < listaObras.length; i++) {
            const obra = listaObras[i] || {};
            if (esEdicion && String(obra.id) === String(idEdicion)) {
                continue;
            }
            const generales = obra.datosGenerales || {};
            const nombreExistente = normalizarTexto(obra.nombre || generales.nombre || "");
            if (nombreExistente && nombreExistente === nombre) {
                return "Ya existe una obra social con ese nombre.";
            }
        }
    }

    const tipoCanal = normalizarTexto((canalPresentacion && canalPresentacion.tipo) || "");
    if (tipoCanal === "correo") {
        const correo = ((canalPresentacion && canalPresentacion.correoElectronico) || "").trim();
        if (correo && correo.indexOf("@") === -1) {
            return "Ingresá un correo electrónico válido para el canal de presentación.";
        }
        if (!esEdicion && !correo) {
            return "Ingresá un correo electrónico válido para el canal de presentación.";
        }
    } else if (tipoCanal && !esEdicion) {
        const enlace = ((canalPresentacion && canalPresentacion.enlace) || "").trim();
        if (!enlace) {
            return "Ingresá el enlace directo de la página de la obra social.";
        }
    }

    if (!esEdicion && documentacionRequerida && documentacionRequerida.existeDocumentacion) {
        const docs = Array.isArray(documentacionRequerida.documentos) ? documentacionRequerida.documentos : [];
        for (let i = 0; i < docs.length; i++) {
            const doc = docs[i] || {};
            if (!doc.nombreDocumentacion) {
                return "Completá el nombre del documento requerido #" + (i + 1) + ".";
            }
            if (!doc.archivo) {
                return 'Seleccioná un archivo para el documento requerido "' + doc.nombreDocumentacion + '".';
            }
        }
    }

    return null;
}

//==================================GUARDADO Y COMBOS========================================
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

function seleccionarOpcionCombo(selector, valorBuscado, valorPorDefecto) {
    if (!selector) return;

    const objetivo = normalizarTexto(valorBuscado || "");
    if (objetivo) {
        for (let i = 0; i < selector.options.length; i++) {
            const opcion = selector.options[i];
            if (normalizarTexto(opcion.value) === objetivo || normalizarTexto(opcion.textContent) === objetivo) {
                selector.value = opcion.value;
                return;
            }
        }
    }
    selector.value = valorPorDefecto;
}

//==================================PLANILLA PROPIA DE EMPRESA========================================
function extraerPlanillaDesdeObjeto(origen, clavesPosibles) {
    if (!origen || typeof origen !== "object") return null;

    for (let i = 0; i < clavesPosibles.length; i++) {
        const clave = clavesPosibles[i];
        const candidato = origen[clave];
        if (!candidato) continue;

        if (typeof candidato === "string") {
            return {
                nombreDocumentacion: clave,
                archivo: candidato,
                origen: "indexAdmin",
            };
        }
        if (typeof candidato === "object") {
            const archivo = candidato.archivo || candidato.nombreArchivo || candidato.ruta || candidato.url || "";
            const nombre = candidato.nombreDocumentacion || candidato.nombre || candidato.titulo || "";
            if (archivo || nombre) {
                return {
                    nombreDocumentacion: nombre || "Planilla de la empresa",
                    archivo: archivo,
                    origen: "indexAdmin",
                };
            }
        }
    }
    return null;
}

function buscarPlanillaPropiaEnAlmacenamiento(tipoPlanilla) {
    const clavesPresupuesto = ["planillaPresupuesto", "presupuesto", "planilla_presupuesto"];
    const clavesAsistencia = ["planillaAsistencia", "asistencia", "planilla_asistencia"];
    let clavesObjetivo = clavesAsistencia;
    if (tipoPlanilla === "presupuesto") {
        clavesObjetivo = clavesPresupuesto;
    }

    for (let i = 0; i < CLAVES_DOCUMENTACION_PROPIA.length; i++) {
        const datos = leerGuardado(CLAVES_DOCUMENTACION_PROPIA[i]);
        if (!datos) continue;

        const directa = extraerPlanillaDesdeObjeto(datos, clavesObjetivo);
        if (directa) return directa;

        if (datos.documentacion && typeof datos.documentacion === "object") {
            const enDoc = extraerPlanillaDesdeObjeto(datos.documentacion, clavesObjetivo);
            if (enDoc) return enDoc;
        }

        if (Array.isArray(datos.documentos)) {
            for (let j = 0; j < datos.documentos.length; j++) {
                const doc = datos.documentos[j];
                if (!doc || typeof doc !== "object") continue;
                const tipoDoc = normalizarTexto(doc.tipo || doc.categoria || doc.clave || "");
                let coincide = tipoDoc.indexOf("asistencia") !== -1;
                if (tipoPlanilla === "presupuesto") {
                    coincide = tipoDoc.indexOf("presupuesto") !== -1;
                }
                if (coincide) {
                    const archivo = doc.archivo || doc.nombreArchivo || doc.ruta || "";
                    const nombre = doc.nombreDocumentacion || doc.nombre || "";
                    if (archivo || nombre) {
                        return {
                            nombreDocumentacion: nombre || "Planilla de la empresa",
                            archivo: archivo,
                            origen: "indexAdmin",
                        };
                    }
                }
            }
        }
    }

    return null;
}

function actualizarAvisoPlanillaEmpresa(campoReferencia, planillaEmpresa, etiquetaPorDefecto) {
    if (!campoReferencia) return;
    const contenedor = campoReferencia.closest(".campo-individual");
    if (!contenedor) return;

    let aviso = contenedor.querySelector(".aviso-planilla-empresa");
    if (!planillaEmpresa) {
        if (aviso) aviso.remove();
        return;
    }

    if (!aviso) {
        aviso = document.createElement("small");
        aviso.className = "aviso-planilla-empresa";
        contenedor.appendChild(aviso);
    }

    const textoNombre = planillaEmpresa.nombreDocumentacion || etiquetaPorDefecto;
    let textoArchivo = "";
    if (planillaEmpresa.archivo) {
        textoArchivo = " (" + planillaEmpresa.archivo + ")";
    }
    aviso.textContent = "Usará la planilla guardada en indexAdmin: " + textoNombre + textoArchivo;
}

function mostrarAvisoArchivoGuardado(campoArchivo, nombreArchivo) {
    if (!campoArchivo) return;
    const contenedor = campoArchivo.closest(".campo-individual");
    if (!contenedor) return;

    let aviso = contenedor.querySelector(".texto-archivo-actual");
    if (!nombreArchivo) {
        if (aviso) aviso.remove();
        return;
    }

    if (!aviso) {
        aviso = document.createElement("small");
        aviso.className = "texto-archivo-actual";
        contenedor.appendChild(aviso);
    }
    aviso.textContent = "Archivo actual: " + nombreArchivo;
}

function alternarCamposPlanilla(tipoPlanilla) {
    const elementos = obtenerElementosFormularioObraSocial();
    const esPresupuesto = tipoPlanilla === "presupuesto";
    let selectorTipo = elementos.tipoFichaAsistencia;
    let contenedorNombre = elementos.contenedorNombreAsistencia;
    let contenedorArchivo = elementos.contenedorArchivoAsistencia;
    let campoArchivo = elementos.archivoAsistencia;
    let etiquetaPorDefecto = "Planilla de asistencia";

    if (esPresupuesto) {
        selectorTipo = elementos.tipoFichaPresupuesto;
        contenedorNombre = elementos.contenedorNombrePresupuesto;
        contenedorArchivo = elementos.contenedorArchivoPresupuesto;
        campoArchivo = elementos.archivoPresupuesto;
        etiquetaPorDefecto = "Planilla de presupuesto";
    }

    if (!selectorTipo) return;

    const esPropiaEmpresa = esFichaPropiaEmpresa(selectorTipo.value);
    const mostrarCamposManuales = !esPropiaEmpresa;

    if (contenedorNombre) contenedorNombre.hidden = !mostrarCamposManuales;
    if (contenedorArchivo) contenedorArchivo.hidden = !mostrarCamposManuales;

    if (esPropiaEmpresa) {
        const planillaEmpresa = buscarPlanillaPropiaEnAlmacenamiento(tipoPlanilla);
        actualizarAvisoPlanillaEmpresa(selectorTipo, planillaEmpresa, etiquetaPorDefecto);
        mostrarAvisoArchivoGuardado(campoArchivo, "");
    } else {
        actualizarAvisoPlanillaEmpresa(selectorTipo, null, "");
        const archivoGuardado = campoArchivo && campoArchivo.dataset ? campoArchivo.dataset.archivoActual || "" : "";
        mostrarAvisoArchivoGuardado(campoArchivo, archivoGuardado);
    }
}

function alternarCamposPlanillas() {
    alternarCamposPlanilla("presupuesto");
    alternarCamposPlanilla("asistencia");
}

//==================================CANAL Y DOCUMENTACIÓN========================================
function alternarCamposCanalPresentacion() {
    const elementos = obtenerElementosFormularioObraSocial();
    const valorCanal = obtenerValorRadio("canal-presentacion");
    const esCorreo = normalizarTexto(valorCanal) === "correo";

    if (elementos.camposPaginaWeb) {
        elementos.camposPaginaWeb.hidden = esCorreo;
    }
    if (elementos.camposCorreoElectronico) {
        elementos.camposCorreoElectronico.hidden = !esCorreo;
    }
}

function alternarSeccionDocumentacionRequerida() {
    const elementos = obtenerElementosFormularioObraSocial();
    if (!elementos.seccionDocumentacion) return;

    const valorExiste = obtenerValorRadio("existe-documentacion-requerida");
    elementos.seccionDocumentacion.hidden = normalizarTexto(valorExiste) !== "si";
}

function leerNombreArchivo(campoArchivo, archivoPrevio) {
    if (campoArchivo && campoArchivo.files && campoArchivo.files[0]) {
        return campoArchivo.files[0].name;
    }
    if (archivoPrevio) {
        return archivoPrevio;
    }
    if (campoArchivo && campoArchivo.dataset && campoArchivo.dataset.archivoActual) {
        return campoArchivo.dataset.archivoActual;
    }
    return null;
}

function mostrarArchivoGuardadoEnEtiqueta(campoArchivo, archivoPrevio) {
    if (!campoArchivo) return;

    const nombreArchivo = archivoPrevio || "";
    campoArchivo.dataset.archivoActual = nombreArchivo;

    const contenedorCampo = campoArchivo.closest(".campo-individual");
    const etiqueta = contenedorCampo ? contenedorCampo.querySelector("label") : null;
    if (!etiqueta) return;

    let marcaArchivo = etiqueta.querySelector(".archivo-guardado-inline");
    if (!marcaArchivo) {
        marcaArchivo = document.createElement("span");
        marcaArchivo.className = "archivo-guardado-inline";
        etiqueta.appendChild(marcaArchivo);
    }
    marcaArchivo.textContent = nombreArchivo ? " (" + nombreArchivo + ")" : "";
}

function limpiarEstadosArchivosFijos(elementos) {
    const campos = [elementos.archivoPresupuesto, elementos.archivoAsistencia];
    for (let i = 0; i < campos.length; i++) {
        const campo = campos[i];
        if (!campo) continue;
        campo.dataset.archivoActual = "";
        const contenedorCampo = campo.closest(".campo-individual");
        const marcaArchivo = contenedorCampo ? contenedorCampo.querySelector(".archivo-guardado-inline") : null;
        if (marcaArchivo) {
            marcaArchivo.textContent = "";
        }
        mostrarAvisoArchivoGuardado(campo, "");
    }
}

function asegurarPlantillaDocumentoRequerido(contenedorLista) {
    if (!contenedorLista) return null;
    if (!plantillaDocumentoRequerido) {
        const bloqueInicial = contenedorLista.querySelector(".item-documento-requerido");
        if (!bloqueInicial) return null;
        plantillaDocumentoRequerido = bloqueInicial.cloneNode(true);
    }
    return plantillaDocumentoRequerido;
}

function crearTarjetaDocumentoRequerido(contenedorLista, indice, datosPrevios) {
    const plantilla = asegurarPlantillaDocumentoRequerido(contenedorLista);
    if (!plantilla) return null;

    const tarjeta = plantilla.cloneNode(true);
    const datos = datosPrevios || {};
    const archivoPrevio = datos.archivo || "";
    const numeroDocumento = indice + 1;

    const titulo = tarjeta.querySelector(".titulo-contenedor-documentacion");
    if (titulo) {
        titulo.textContent = "Documento #" + numeroDocumento;
    }

    const formularioInterno = tarjeta.querySelector(".formulario");
    if (formularioInterno) {
        formularioInterno.id = "formulario-documentacion-requerida-" + numeroDocumento;
    }

    const etiquetaNombre = tarjeta.querySelector('label[for^="nombre-documentacion"]');
    const inputNombre = tarjeta.querySelector('input[type="text"]');
    const idNombre = "nombre-documentacion-" + numeroDocumento;
    if (inputNombre) {
        inputNombre.id = idNombre;
        inputNombre.required = false;
        inputNombre.removeAttribute("required");
        inputNombre.value = datos.nombre || datos.nombreDocumentacion || "";
    }
    if (etiquetaNombre) {
        etiquetaNombre.setAttribute("for", idNombre);
    }

    const etiquetaArchivo = tarjeta.querySelector('label[for^="archivo-documentacion"]');
    const inputArchivo = tarjeta.querySelector('input[type="file"]');
    const idArchivo = "archivo-documentacion-" + numeroDocumento;
    if (inputArchivo) {
        inputArchivo.id = idArchivo;
        inputArchivo.required = false;
        inputArchivo.removeAttribute("required");
        inputArchivo.value = "";
        inputArchivo.dataset.archivoActual = archivoPrevio;
        mostrarArchivoGuardadoEnEtiqueta(inputArchivo, archivoPrevio);
    }
    if (etiquetaArchivo) {
        etiquetaArchivo.setAttribute("for", idArchivo);
    }

    tarjeta.dataset.docId = datos.id || "doc-extra-" + numeroDocumento;
    tarjeta.dataset.archivoActual = archivoPrevio;
    return tarjeta;
}

function agregarDocumentoRequerido(contenedorLista, datosPrevios) {
    if (!contenedorLista) return;
    const tarjetasActuales = obtenerTarjetasDocumentosRequeridos(contenedorLista);
    const tarjeta = crearTarjetaDocumentoRequerido(contenedorLista, tarjetasActuales.length, datosPrevios);
    if (!tarjeta) return;

    contenedorLista.appendChild(tarjeta);
}

function resetearDocumentosRequeridos(contenedorLista, listaDocs) {
    if (!contenedorLista) return;
    asegurarPlantillaDocumentoRequerido(contenedorLista);

    contenedorLista.innerHTML = "";
    const docs = Array.isArray(listaDocs) ? listaDocs : [];

    if (docs.length === 0) {
        const tarjetaInicial = crearTarjetaDocumentoRequerido(contenedorLista, 0, null);
        if (tarjetaInicial) {
            contenedorLista.appendChild(tarjetaInicial);
        }
        return;
    }

    for (let i = 0; i < docs.length; i++) {
        const tarjeta = crearTarjetaDocumentoRequerido(contenedorLista, i, docs[i]);
        if (tarjeta) {
            contenedorLista.appendChild(tarjeta);
        }
    }
}

function armarPlanilla(tipoPlanilla, selectorTipo, campoNombre, campoArchivo, planillaPrevia) {
    const tipoFicha = selectorTipo ? selectorTipo.value : "ficha-propia-empresa";
    const previa = planillaPrevia || {};

    if (esFichaPropiaEmpresa(tipoFicha)) {
        const planillaEmpresa = buscarPlanillaPropiaEnAlmacenamiento(tipoPlanilla);
        const nombreEmpresa = planillaEmpresa
            ? planillaEmpresa.nombreDocumentacion
            : (tipoPlanilla === "presupuesto" ? "Planilla de presupuesto (empresa)" : "Planilla de asistencia (empresa)");
        const archivoEmpresa = planillaEmpresa ? planillaEmpresa.archivo : null;

        return {
            tipoFicha: tipoFicha,
            usaDocumentacionEmpresa: true,
            nombreDocumentacion: nombreEmpresa,
            archivo: archivoEmpresa || null,
        };
    }

    return {
        tipoFicha: tipoFicha,
        usaDocumentacionEmpresa: false,
        nombreDocumentacion: campoNombre ? campoNombre.value.trim() : "",
        archivo: leerNombreArchivo(campoArchivo, previa.archivo),
    };
}

function recolectarDocumentacionRequerida(elementos, obraPrevia) {
    const docPrevia = (obraPrevia && obraPrevia.documentacionRequerida) || {};
    const docsPrevios = Array.isArray(docPrevia.documentos) ? docPrevia.documentos : [];
    const presupuestoPrevio = docPrevia.planillaPresupuesto || {};
    const asistenciaPrevio = docPrevia.planillaAsistencia || {};

    const existeDocumentacion = normalizarTexto(obtenerValorRadio("existe-documentacion-requerida")) === "si";
    const documentosRecolectados = [];

    if (existeDocumentacion) {
        const tarjetas = obtenerTarjetasDocumentosRequeridos(elementos.listaDocumentosRequeridos);
        for (let i = 0; i < tarjetas.length; i++) {
            const tarjeta = tarjetas[i];
            const inputNombre = tarjeta.querySelector('input[type="text"]');
            const inputArchivo = tarjeta.querySelector('input[type="file"]');

            const nombreDoc = inputNombre ? inputNombre.value.trim() : "";
            const previo = docsPrevios[i] || null;
            let archivoPrevio = tarjeta.dataset.archivoActual || "";
            if (!archivoPrevio && previo && previo.archivo) {
                archivoPrevio = previo.archivo;
            }
            const archivo = leerNombreArchivo(inputArchivo, archivoPrevio);
            const idDoc = tarjeta.dataset.docId || (previo && previo.id) || ("doc-extra-" + (i + 1));

            if (nombreDoc || archivo) {
                documentosRecolectados.push({
                    id: idDoc,
                    origen: "obra-social-extra",
                    nombre: nombreDoc,
                    nombreDocumentacion: nombreDoc,
                    archivo: archivo,
                });
            }
        }
    }

    return {
        existeDocumentacion: existeDocumentacion,
        documentos: documentosRecolectados,
        planillaPresupuesto: armarPlanilla(
            "presupuesto",
            elementos.tipoFichaPresupuesto,
            elementos.nombrePresupuesto,
            elementos.archivoPresupuesto,
            presupuestoPrevio
        ),
        planillaAsistencia: armarPlanilla(
            "asistencia",
            elementos.tipoFichaAsistencia,
            elementos.nombreAsistencia,
            elementos.archivoAsistencia,
            asistenciaPrevio
        ),
    };
}

function sincronizarDocumentacionObraSocialEnClientes(idObraSocial, nombreObraSocial, documentosObra) {
    const listaClientes = obtenerListaAlmacenada("clientes", "clientes");
    if (!Array.isArray(listaClientes) || listaClientes.length === 0) return;

    const extras = Array.isArray(documentosObra) ? documentosObra : [];
    const nombreObraNorm = normalizarTexto(nombreObraSocial || "");
    let huboCambios = false;

    const clientesActualizados = listaClientes.map(function (cliente) {
        if (!cliente || typeof cliente !== "object") return cliente;

        const coincideId = idObraSocial !== null && idObraSocial !== undefined && String(cliente.obraSocialId) === String(idObraSocial);
        const clienteObraNorm = normalizarTexto(cliente.obraSocialNombre || cliente.obraSocial || "");
        const coincideNombre = Boolean(nombreObraNorm && clienteObraNorm && clienteObraNorm === nombreObraNorm);

        if (!coincideId && !coincideNombre) return cliente;

        const docsActuales = Array.isArray(cliente.documentacion) ? cliente.documentacion : [];
        const docsPropios = docsActuales.filter(function (doc) {
            return doc && doc.origen !== "obra-social-extra";
        });
        const extrasPrevios = docsActuales.filter(function (doc) {
            return doc && doc.origen === "obra-social-extra";
        });

        const extrasSincronizados = extras.map(function (docOs, idx) {
            const docId = docOs.id || ("doc-extra-" + (idx + 1));
            const nombreOs = docOs.nombreDocumentacion || docOs.nombre || "";
            const previo = extrasPrevios.find(function (p) {
                return (p.docId && String(p.docId) === String(docId)) || normalizarTexto(p.nombre) === normalizarTexto(nombreOs);
            });

            return {
                id: previo ? previo.id : ("cli-os-" + String(idObraSocial || nombreObraNorm) + "-" + docId),
                docId: docId,
                origen: "obra-social-extra",
                nombre: nombreOs,
                archivo: docOs.archivo || (previo ? previo.archivo : null),
                estado: previo ? previo.estado : "pendiente",
            };
        });

        huboCambios = true;
        return Object.assign({}, cliente, {
            obraSocialId: cliente.obraSocialId || idObraSocial,
            documentacion: docsPropios.concat(extrasSincronizados),
        });
    });

    if (huboCambios) {
        guardarEnAlmacenamiento("clientes", clientesActualizados);
    }
}

//==================================ESTADO FORMULARIO========================================
export function limpiarFormularioObraSocial() {
    const elementos = obtenerElementosFormularioObraSocial();
    idObraSocialEnEdicion = null;

    if (elementos.formulario) {
        elementos.formulario.reset();
        desactivarRequiredFormulario(elementos.formulario);
    }
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Agregar nueva obra social";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Agregar obra social";

    establecerValorRadio("canal-presentacion", "Página web de la obra social");
    alternarCamposCanalPresentacion();

    establecerValorRadio("existe-documentacion-requerida", "No");
    alternarSeccionDocumentacionRequerida();

    limpiarEstadosArchivosFijos(elementos);
    resetearDocumentosRequeridos(elementos.listaDocumentosRequeridos, []);
    alternarCamposPlanillas();
}

export function cargarObraSocialEnFormulario(obraSocial) {
    if (!obraSocial) return;

    const elementos = obtenerElementosFormularioObraSocial();
    desactivarRequiredFormulario(elementos.formulario);

    const generales = obraSocial.datosGenerales || {};
    const canal = obraSocial.canalPresentacion || {};
    const docReq = obraSocial.documentacionRequerida || {};
    const presupuesto = docReq.planillaPresupuesto || {};
    const asistencia = docReq.planillaAsistencia || {};

    idObraSocialEnEdicion = obraSocial.id;
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Editar obra social";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Actualizar obra social";

    if (elementos.campoNombre) {
        elementos.campoNombre.value = obraSocial.nombre || generales.nombre || "";
    }
    seleccionarOpcionCombo(elementos.selectEstadoPago, generales.estadoPago || "Pendiente", "Pendiente");
    seleccionarOpcionCombo(elementos.selectModalidad, generales.modalidad || "Módulo completo", "Módulo completo");
    seleccionarOpcionCombo(elementos.selectEstadoActividad, generales.estadoActividad || "Activo", "Activo");

    const tipoCanal = canal.tipo || "Página web de la obra social";
    establecerValorRadio("canal-presentacion", tipoCanal);
    alternarCamposCanalPresentacion();

    if (elementos.campoNombreReferencia) elementos.campoNombreReferencia.value = canal.nombreReferencia || "";
    if (elementos.campoEnlaceObraSocial) elementos.campoEnlaceObraSocial.value = canal.enlace || "";
    if (elementos.campoCorreoElectronico) elementos.campoCorreoElectronico.value = canal.correoElectronico || "";

    const existeDoc = docReq.existeDocumentacion ? "Si" : "No";
    establecerValorRadio("existe-documentacion-requerida", existeDoc);
    alternarSeccionDocumentacionRequerida();

    seleccionarOpcionCombo(elementos.tipoFichaPresupuesto, presupuesto.tipoFicha || "ficha-propia-empresa", "ficha-propia-empresa");
    if (elementos.nombrePresupuesto && !presupuesto.usaDocumentacionEmpresa) {
        elementos.nombrePresupuesto.value = presupuesto.nombreDocumentacion || "";
    }
    mostrarArchivoGuardadoEnEtiqueta(
        elementos.archivoPresupuesto,
        presupuesto.usaDocumentacionEmpresa ? "" : (presupuesto.archivo || "")
    );

    seleccionarOpcionCombo(elementos.tipoFichaAsistencia, asistencia.tipoFicha || "ficha-propia-empresa", "ficha-propia-empresa");
    if (elementos.nombreAsistencia && !asistencia.usaDocumentacionEmpresa) {
        elementos.nombreAsistencia.value = asistencia.nombreDocumentacion || "";
    }
    mostrarArchivoGuardadoEnEtiqueta(
        elementos.archivoAsistencia,
        asistencia.usaDocumentacionEmpresa ? "" : (asistencia.archivo || "")
    );

    resetearDocumentosRequeridos(elementos.listaDocumentosRequeridos, docReq.documentos);
    alternarCamposPlanillas();
}

export function limpiarSiEraObraSocialEnEdicion(idRegistro) {
    if (idObraSocialEnEdicion !== null && String(idObraSocialEnEdicion) === String(idRegistro)) {
        limpiarFormularioObraSocial();
    }
}

//==================================INICIALIZACIÓN========================================
export function inicializarFormularioObraSocial(opciones) {
    const config = opciones || {};
    claveGuardadoReferencia = config.claveGuardado || "obrasSociales";

    const elementos = obtenerElementosFormularioObraSocial();
    desactivarRequiredFormulario(elementos.formulario);
    asegurarPlantillaDocumentoRequerido(elementos.listaDocumentosRequeridos);
    resetearDocumentosRequeridos(elementos.listaDocumentosRequeridos, []);
    alternarCamposCanalPresentacion();
    alternarSeccionDocumentacionRequerida();
    alternarCamposPlanillas();

    const radiosCanal = document.querySelectorAll('#agregar-obra-social input[type="radio"][name="canal-presentacion"]');
    for (let i = 0; i < radiosCanal.length; i++) {
        radiosCanal[i].addEventListener("change", alternarCamposCanalPresentacion);
    }

    const radiosDoc = document.querySelectorAll('#agregar-obra-social input[type="radio"][name="existe-documentacion-requerida"]');
    for (let i = 0; i < radiosDoc.length; i++) {
        radiosDoc[i].addEventListener("change", alternarSeccionDocumentacionRequerida);
    }

    if (elementos.tipoFichaPresupuesto) {
        elementos.tipoFichaPresupuesto.addEventListener("change", function () {
            alternarCamposPlanilla("presupuesto");
        });
    }

    if (elementos.tipoFichaAsistencia) {
        elementos.tipoFichaAsistencia.addEventListener("change", function () {
            alternarCamposPlanilla("asistencia");
        });
    }

    if (elementos.botonAgregarDoc && elementos.listaDocumentosRequeridos) {
        elementos.botonAgregarDoc.addEventListener("click", function () {
            agregarDocumentoRequerido(elementos.listaDocumentosRequeridos, null);
        });
    }

    if (elementos.botonCancelar) {
        elementos.botonCancelar.addEventListener("click", limpiarFormularioObraSocial);
    }

    if (!elementos.formulario) return;

    elementos.formulario.addEventListener("submit", function (evento) {
        evento.preventDefault();

        const listaObras = obtenerListaAlmacenada(claveGuardadoReferencia, "obrasSociales");
        let obraPrevia = null;
        if (idObraSocialEnEdicion !== null) {
            for (let i = 0; i < listaObras.length; i++) {
                if (listaObras[i] && String(listaObras[i].id) === String(idObraSocialEnEdicion)) {
                    obraPrevia = listaObras[i];
                    break;
                }
            }
        }

        const previaGenerales = (obraPrevia && obraPrevia.datosGenerales) || {};
        const nombreIngresado = elementos.campoNombre ? elementos.campoNombre.value.trim() : "";
        const nombreFinal = nombreIngresado || (obraPrevia ? (obraPrevia.nombre || previaGenerales.nombre || "") : "");

        const datosGenerales = {
            nombre: nombreFinal,
            estadoPago: elementos.selectEstadoPago ? elementos.selectEstadoPago.value : (previaGenerales.estadoPago || "Pendiente"),
            modalidad: elementos.selectModalidad ? elementos.selectModalidad.value : (previaGenerales.modalidad || "Módulo completo"),
            estadoActividad: elementos.selectEstadoActividad ? elementos.selectEstadoActividad.value : (previaGenerales.estadoActividad || "Activo"),
        };

        const previaCanal = (obraPrevia && obraPrevia.canalPresentacion) || {};
        const tipoCanal = obtenerValorRadio("canal-presentacion") || previaCanal.tipo || "Página web de la obra social";
        const canalPresentacion = {
            tipo: tipoCanal,
            nombreReferencia: elementos.campoNombreReferencia ? elementos.campoNombreReferencia.value.trim() : (previaCanal.nombreReferencia || ""),
            enlace: elementos.campoEnlaceObraSocial ? elementos.campoEnlaceObraSocial.value.trim() : (previaCanal.enlace || ""),
            correoElectronico: elementos.campoCorreoElectronico ? elementos.campoCorreoElectronico.value.trim() : (previaCanal.correoElectronico || ""),
        };

        const documentacionRequerida = recolectarDocumentacionRequerida(elementos, obraPrevia);

        const errorValidacion = validacionDatosObraSocial(
            listaObras,
            datosGenerales,
            canalPresentacion,
            documentacionRequerida,
            idObraSocialEnEdicion
        );
        if (errorValidacion) {
            alert(errorValidacion);
            return;
        }

        const registroObraSocial = {
            nombre: datosGenerales.nombre,
            estado: datosGenerales.estadoActividad,
            datosGenerales: datosGenerales,
            canalPresentacion: canalPresentacion,
            documentacionRequerida: documentacionRequerida,
        };

        let mensajeConfirmacion = "La obra social se agregó correctamente.";
        let idGuardado = null;
        const nuevaLista = [];

        if (idObraSocialEnEdicion !== null) {
            mensajeConfirmacion = "La obra social se actualizó correctamente.";
            idGuardado = idObraSocialEnEdicion;
            for (let i = 0; i < listaObras.length; i++) {
                const obra = listaObras[i];
                if (obra && String(obra.id) === String(idObraSocialEnEdicion)) {
                    nuevaLista.push(Object.assign({}, obra, registroObraSocial));
                } else {
                    nuevaLista.push(obra);
                }
            }
        } else {
            let maxId = 0;
            for (let i = 0; i < listaObras.length; i++) {
                const n = Number(listaObras[i] && listaObras[i].id) || 0;
                if (n > maxId) maxId = n;
            }
            idGuardado = maxId + 1;
            for (let i = 0; i < listaObras.length; i++) {
                nuevaLista.push(listaObras[i]);
            }
            nuevaLista.push(Object.assign({ id: idGuardado }, registroObraSocial));
        }

        guardarEnAlmacenamiento(claveGuardadoReferencia, nuevaLista);
        sincronizarDocumentacionObraSocialEnClientes(
            idGuardado,
            datosGenerales.nombre,
            documentacionRequerida.documentos
        );

        limpiarFormularioObraSocial();
        alert(mensajeConfirmacion);

        if (typeof config.alGuardar === "function") {
            config.alGuardar(nuevaLista);
        }
    });
}
