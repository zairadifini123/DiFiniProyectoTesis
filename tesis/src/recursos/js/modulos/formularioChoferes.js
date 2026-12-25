//====================IMPORTACIONES==============================
import { guardarEnAlmacenamiento, leerGuardado } from "./almacenamientoLocal.js";
import { rellenarCombos } from "./rellenarCombos.js";
import { normalizarTexto } from "./texto.js";
import { validarVencimientos } from "./fechasVencimiento.js";

//======================VARIABLES=====================================
const CLAVE_VEHICULOS = "vehiculos";

let idChoferEnEdicion = null;
let vehiculosReferencia = [];
let claveGuardadoReferencia = "choferes";
let plantillaBloqueExtra = null;

//=============================ELEMENTOS====================================
export function obtenerElementosFormularioChofer() {
    const seccionFormulario = document.getElementById("agregar-chofer");
    let tituloSeccion = null;
    if (seccionFormulario) {
        tituloSeccion = seccionFormulario.querySelector(".titulo-principal");
    }

    let formulario = document.getElementById("formulario-chofer-completo");
    if (!formulario && seccionFormulario) {
        formulario = seccionFormulario.querySelector("form");
    }

    let tarjetaMasDoc = null;
    if (seccionFormulario) {
        tarjetaMasDoc = seccionFormulario.querySelector(".tarjeta-mas-documentacion");
    }

    return {
        seccionFormulario: seccionFormulario,
        formulario: formulario,
        tituloSeccion: tituloSeccion,
        campoNombre: document.getElementById("nombreChofer"),
        campoApellido: document.getElementById("apellidoChofer"),
        campoTelefono: document.getElementById("telefonoChofer"),
        campoDni: document.getElementById("dniChofer"),
        campoDomicilio: document.getElementById("domicilioChofer"),
        selectVehiculo: document.getElementById("vehiculo"),
        selectEstadoOperativo: document.getElementById("estado-operativo"),
        campoObservaciones: document.getElementById("descripcionChofer"),
        vencimientoCarnet: document.getElementById("fechaVencimientoCarnet"),
        archivoCarnet: document.getElementById("archivoCarnet"),
        vencimientoAntecedentes: document.getElementById("fechaVencimientoAntecedentes"),
        archivoAntecedentes: document.getElementById("archivoAntecedentes"),
        archivoMonotributo: document.getElementById("archivoMonotributo"),
        tarjetaMasDocumentacion: tarjetaMasDoc,
        botonAgregarDoc: document.getElementById("boton-agregar-documentacion-extra"),
        botonGuardar: document.getElementById("boton-guardar-chofer"),
        botonCancelar: document.getElementById("boton-cancelar-chofer"),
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

function validacionDatosChofer(listaChoferes, datosGenerales, idEdicion) {
    const dniNuevo = limpiarDigitos(datosGenerales && datosGenerales.dni);
    const nombreNuevo = normalizarTexto((datosGenerales && datosGenerales.nombre) || "");
    const apellidoNuevo = normalizarTexto((datosGenerales && datosGenerales.apellido) || "");

    if (!nombreNuevo || !apellidoNuevo) {
        return "Ingresá el nombre y el apellido del chofer.";
    }
    if (!dniNuevo) {
        return "Ingresá el DNI del chofer.";
    }

    for (let i = 0; i < listaChoferes.length; i++) {
        const chofer = listaChoferes[i] || {};
        if (idEdicion !== null && String(chofer.id) === String(idEdicion)) {
            continue;
        }
        const personales = chofer.datosPersonales || {};
        const generalesExistentes = chofer.datosGenerales || {};
        const dniExistente = limpiarDigitos(
            chofer.dni || personales.dni || generalesExistentes.dni
        );
        if (dniExistente && dniExistente === dniNuevo) {
            return "Ya existe un chofer con ese DNI.";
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

function obtenerVehiculosDisponibles() {
    const listaGuardada = obtenerListaAlmacenada(CLAVE_VEHICULOS, "vehiculos");
    if (listaGuardada.length > 0) {
        vehiculosReferencia = listaGuardada;
    }
    return vehiculosReferencia;
}

function formatearVehiculoCombo(vehiculo) {
    if (!vehiculo) return "";
    if (typeof vehiculo === "string") return vehiculo;
    const generales = vehiculo.datosGenerales || {};
    const patente = generales.patente || vehiculo.patente || "";
    const modelo = generales.marcaModelo || generales.modelo || vehiculo.marcaModelo || "";
    if (patente && modelo) {
        return patente + " - " + modelo;
    }
    return patente || modelo || "";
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

//==================================DOCUMENTACIÓN========================================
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
    const campos = [
        elementos.archivoCarnet,
        elementos.archivoAntecedentes,
        elementos.archivoMonotributo,
    ];
    for (let i = 0; i < campos.length; i++) {
        const campo = campos[i];
        if (!campo) continue;
        campo.dataset.archivoActual = "";
        const contenedorCampo = campo.closest(".campo-individual");
        const marcaArchivo = contenedorCampo ? contenedorCampo.querySelector(".archivo-guardado-inline") : null;
        if (marcaArchivo) {
            marcaArchivo.textContent = "";
        }
    }
}

function asegurarPlantillaDocExtra(tarjeta) {
    if (!tarjeta) return null;
    if (!plantillaBloqueExtra) {
        const bloqueInicial = tarjeta.querySelector(".campos-formulario-choferes");
        if (!bloqueInicial) return null;
        plantillaBloqueExtra = bloqueInicial.cloneNode(true);
    }
    return plantillaBloqueExtra;
}

function crearBloqueDocExtra(tarjeta, datosPrevios) {
    const plantilla = asegurarPlantillaDocExtra(tarjeta);
    if (!plantilla) return null;

    const bloque = plantilla.cloneNode(true);
    const datos = datosPrevios || {};

    const inputNombre = bloque.querySelector('input[type="text"]');
    const inputFecha = bloque.querySelector('input[type="date"]');
    const inputArchivo = bloque.querySelector('input[type="file"]');

    if (inputNombre) {
        inputNombre.removeAttribute("id");
        inputNombre.value = datos.nombre || datos.nombreDocumentacion || "";
    }
    if (inputFecha) {
        inputFecha.removeAttribute("id");
        inputFecha.value = datos.fechaVencimiento || "";
    }
    if (inputArchivo) {
        inputArchivo.removeAttribute("id");
        inputArchivo.value = "";
        inputArchivo.dataset.archivoActual = datos.archivo || "";
    }
    bloque.dataset.archivoActual = datos.archivo || "";

    return bloque;
}

function agregarDocExtra(tarjeta, datosPrevios) {
    if (!tarjeta) return;
    const bloque = crearBloqueDocExtra(tarjeta, datosPrevios);
    if (!bloque) return;

    tarjeta.appendChild(bloque);
    tarjeta.hidden = false;
}

function resetearDocsExtra(tarjeta, listaDocs) {
    if (!tarjeta) return;
    asegurarPlantillaDocExtra(tarjeta);

    const bloquesActuales = tarjeta.querySelectorAll(".campos-formulario-choferes");
    for (let i = 0; i < bloquesActuales.length; i++) {
        bloquesActuales[i].remove();
    }

    const docs = Array.isArray(listaDocs) ? listaDocs : [];
    for (let i = 0; i < docs.length; i++) {
        const bloque = crearBloqueDocExtra(tarjeta, docs[i]);
        if (bloque) {
            tarjeta.appendChild(bloque);
        }
    }

    tarjeta.hidden = docs.length === 0;
}

function recolectarDocumentacionChofer(elementos, choferPrevio) {
    const docPrevia = (choferPrevio && (choferPrevio.documentacion || choferPrevio.documentacionRequerida)) || {};
    const carnetPrevio = docPrevia.carnetConducir || {};
    const antecedentesPrevios = docPrevia.antecedentesPenales || {};
    const monotributoPrevio = docPrevia.constanciaMonotributo || {};

    const extraPrevioLista = Array.isArray(docPrevia.documentacionAdicional)
        ? docPrevia.documentacionAdicional
        : [];
    const extraRecolectado = [];

    const bloques = elementos.tarjetaMasDocumentacion
        ? elementos.tarjetaMasDocumentacion.querySelectorAll(".campos-formulario-choferes")
        : [];

    for (let i = 0; i < bloques.length; i++) {
        const bloque = bloques[i];
        const inputNombre = bloque.querySelector('input[type="text"]');
        const inputFecha = bloque.querySelector('input[type="date"]');
        const inputArchivo = bloque.querySelector('input[type="file"]');

        const nombre = inputNombre ? inputNombre.value.trim() : "";
        const fecha = inputFecha ? inputFecha.value : "";
        const previo = extraPrevioLista[i] || null;
        let archivoPrevio = bloque.dataset.archivoActual || "";
        if (previo && previo.archivo) {
            archivoPrevio = previo.archivo;
        }
        const archivo = leerNombreArchivo(inputArchivo, archivoPrevio);

        if (nombre || fecha || archivo) {
            extraRecolectado.push({
                nombre: nombre || "Documentación adicional",
                nombreDocumentacion: nombre || "Documentación adicional",
                fechaVencimiento: fecha || null,
                archivo: archivo,
            });
        }
    }

    return {
        carnetConducir: {
            fechaVencimiento: elementos.vencimientoCarnet ? elementos.vencimientoCarnet.value : "",
            archivo: leerNombreArchivo(elementos.archivoCarnet, carnetPrevio.archivo),
        },
        antecedentesPenales: {
            fechaVencimiento: elementos.vencimientoAntecedentes ? elementos.vencimientoAntecedentes.value : "",
            archivo: leerNombreArchivo(elementos.archivoAntecedentes, antecedentesPrevios.archivo),
        },
        constanciaMonotributo: {
            archivo: leerNombreArchivo(elementos.archivoMonotributo, monotributoPrevio.archivo),
        },
        documentacionAdicional: extraRecolectado,
    };
}

//==================================ESTADO FORMULARIO========================================
export function limpiarFormularioChofer() {
    const elementos = obtenerElementosFormularioChofer();
    idChoferEnEdicion = null;

    if (elementos.formulario) {
        elementos.formulario.reset();
        desactivarRequiredFormulario(elementos.formulario);
    }
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Agregar nuevo chofer";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Agregar chofer";

    limpiarEstadosArchivosFijos(elementos);
    resetearDocsExtra(elementos.tarjetaMasDocumentacion, []);
}

export function cargarChoferEnFormulario(chofer) {
    if (!chofer) return;

    const elementos = obtenerElementosFormularioChofer();
    desactivarRequiredFormulario(elementos.formulario);

    const personales = chofer.datosPersonales || {};
    const operativos = chofer.datosOperativos || {};
    const generales = chofer.datosGenerales || {};
    const doc = chofer.documentacion || chofer.documentacionRequerida || {};
    const carnet = doc.carnetConducir || {};
    const antecedentes = doc.antecedentesPenales || {};
    const monotributo = doc.constanciaMonotributo || {};

    idChoferEnEdicion = chofer.id;
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Editar chofer";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Actualizar chofer";

    if (elementos.campoNombre) elementos.campoNombre.value = chofer.nombre || personales.nombre || generales.nombre || "";
    if (elementos.campoApellido) elementos.campoApellido.value = chofer.apellido || personales.apellido || generales.apellido || "";
    if (elementos.campoTelefono) elementos.campoTelefono.value = chofer.telefono || personales.telefono || generales.telefono || "";
    if (elementos.campoDni) elementos.campoDni.value = chofer.dni || personales.dni || generales.dni || "";
    if (elementos.campoDomicilio) elementos.campoDomicilio.value = chofer.domicilio || personales.domicilio || generales.domicilio || "";

    const vehiculoActual = chofer.vehiculo || operativos.vehiculo || generales.vehiculo || "";
    const estadoOpActual = chofer.estadoOperativo || operativos.estadoOperativo || generales.estadoOperativo || "Activo";
    const obsActual = chofer.observaciones || operativos.observaciones || generales.observaciones || "";

    seleccionarOpcionCombo(elementos.selectVehiculo, vehiculoActual, "");
    seleccionarOpcionCombo(elementos.selectEstadoOperativo, estadoOpActual, "Activo");
    if (elementos.campoObservaciones) elementos.campoObservaciones.value = obsActual;

    if (elementos.vencimientoCarnet) elementos.vencimientoCarnet.value = carnet.fechaVencimiento || "";
    if (elementos.vencimientoAntecedentes) elementos.vencimientoAntecedentes.value = antecedentes.fechaVencimiento || "";

    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoCarnet, carnet.archivo || "");
    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoAntecedentes, antecedentes.archivo || "");
    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoMonotributo, monotributo.archivo || "");

    resetearDocsExtra(elementos.tarjetaMasDocumentacion, doc.documentacionAdicional);
}

export function limpiarSiEraChoferEnEdicion(idRegistro) {
    if (idChoferEnEdicion !== null && String(idChoferEnEdicion) === String(idRegistro)) {
        limpiarFormularioChofer();
    }
}

//==================================INICIALIZACIÓN========================================
export function inicializarFormularioChofer(opciones) {
    const config = opciones || {};
    claveGuardadoReferencia = config.claveGuardado || config.claveStorage || "choferes";
    vehiculosReferencia = Array.isArray(config.vehiculos) ? config.vehiculos : [];

    const elementos = obtenerElementosFormularioChofer();
    const vehiculosActuales = obtenerVehiculosDisponibles();
    if (elementos.selectVehiculo && vehiculosActuales.length > 0) {
        rellenarCombos("#vehiculo", vehiculosActuales, formatearVehiculoCombo, "Seleccionar vehículo", "");
    }

    desactivarRequiredFormulario(elementos.formulario);
    resetearDocsExtra(elementos.tarjetaMasDocumentacion, []);

    if (elementos.botonAgregarDoc && elementos.tarjetaMasDocumentacion) {
        elementos.botonAgregarDoc.addEventListener("click", () => {
            agregarDocExtra(elementos.tarjetaMasDocumentacion, null);
        });
    }

    if (elementos.botonCancelar) {
        elementos.botonCancelar.addEventListener("click", limpiarFormularioChofer);
    }

    if (!elementos.formulario) return;

    elementos.formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const listaChoferes = obtenerListaAlmacenada(claveGuardadoReferencia, "choferes");
        let choferPrevio = null;
        if (idChoferEnEdicion !== null) {
            for (let i = 0; i < listaChoferes.length; i++) {
                if (listaChoferes[i] && String(listaChoferes[i].id) === String(idChoferEnEdicion)) {
                    choferPrevio = listaChoferes[i];
                    break;
                }
            }
        }

        const datosGenerales = {
            nombre: elementos.campoNombre ? elementos.campoNombre.value.trim() : "",
            apellido: elementos.campoApellido ? elementos.campoApellido.value.trim() : "",
            telefono: elementos.campoTelefono ? elementos.campoTelefono.value.trim() : "",
            dni: elementos.campoDni ? elementos.campoDni.value.trim() : "",
            domicilio: elementos.campoDomicilio ? elementos.campoDomicilio.value.trim() : "",
            vehiculo: elementos.selectVehiculo ? elementos.selectVehiculo.value : "",
            estadoOperativo: elementos.selectEstadoOperativo ? elementos.selectEstadoOperativo.value : "Activo",
            observaciones: elementos.campoObservaciones ? elementos.campoObservaciones.value.trim() : "",
        };

        const errorValidacion = validacionDatosChofer(listaChoferes, datosGenerales, idChoferEnEdicion);
        if (errorValidacion) {
            alert(errorValidacion);
            return;
        }

        const documentacionArmada = recolectarDocumentacionChofer(elementos, choferPrevio);

        const itemsVencimiento = [
            {
                etiqueta: "Carnet de conducir",
                fechaVencimiento: documentacionArmada.carnetConducir?.fechaVencimiento,
            },
            {
                etiqueta: "Antecedentes penales",
                fechaVencimiento: documentacionArmada.antecedentesPenales?.fechaVencimiento,
            },
        ];

        const extras = Array.isArray(documentacionArmada.documentacionAdicional)
            ? documentacionArmada.documentacionAdicional
            : [];
        for (let i = 0; i < extras.length; i++) {
            itemsVencimiento.push({
                etiqueta: extras[i].nombre || extras[i].nombreDocumentacion || "Documentación adicional",
                fechaVencimiento: extras[i].fechaVencimiento,
            });
        }

        const alertasVencimiento = validarVencimientos(itemsVencimiento);
        if (alertasVencimiento.length > 0) {
            const lineas = alertasVencimiento.map((a) => "- " + a.texto).join("\n");
            const confirmar = confirm("Atención con la documentación:\n" + lineas + "\n\n¿Querés guardar igual?");
            if (!confirmar) return;
        }

        const registroChofer = {
            nombre: datosGenerales.nombre,
            apellido: datosGenerales.apellido,
            dni: datosGenerales.dni,
            telefono: datosGenerales.telefono,
            domicilio: datosGenerales.domicilio,
            vehiculo: datosGenerales.vehiculo,
            estadoOperativo: datosGenerales.estadoOperativo,
            observaciones: datosGenerales.observaciones,
            datosPersonales: {
                nombre: datosGenerales.nombre,
                apellido: datosGenerales.apellido,
                dni: datosGenerales.dni,
                telefono: datosGenerales.telefono,
                domicilio: datosGenerales.domicilio,
            },
            datosOperativos: {
                vehiculo: datosGenerales.vehiculo,
                estadoOperativo: datosGenerales.estadoOperativo,
                observaciones: datosGenerales.observaciones,
            },
            datosGenerales: datosGenerales,
            documentacion: documentacionArmada,
            documentacionRequerida: documentacionArmada,
        };

        let mensajeConfirmacion = "El chofer se agregó correctamente.";
        const nuevaLista = [];

        if (idChoferEnEdicion !== null) {
            mensajeConfirmacion = "El chofer se actualizó correctamente.";
            for (let i = 0; i < listaChoferes.length; i++) {
                const chofer = listaChoferes[i];
                if (chofer && String(chofer.id) === String(idChoferEnEdicion)) {
                    nuevaLista.push(Object.assign({}, chofer, registroChofer));
                } else {
                    nuevaLista.push(chofer);
                }
            }
        } else {
            let maxId = 0;
            for (let i = 0; i < listaChoferes.length; i++) {
                const n = Number(listaChoferes[i] && listaChoferes[i].id) || 0;
                if (n > maxId) maxId = n;
            }
            for (let i = 0; i < listaChoferes.length; i++) {
                nuevaLista.push(listaChoferes[i]);
            }
            nuevaLista.push(Object.assign({ id: maxId + 1 }, registroChofer));
        }

        guardarEnAlmacenamiento(claveGuardadoReferencia, nuevaLista);
        limpiarFormularioChofer();
        alert(mensajeConfirmacion);

        if (typeof config.alGuardar === "function") {
            config.alGuardar(nuevaLista);
        }
    });
}
