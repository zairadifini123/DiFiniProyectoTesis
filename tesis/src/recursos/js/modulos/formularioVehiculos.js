//====================IMPORTACIONES==============================
import { guardarEnAlmacenamiento, leerGuardado } from "./almacenamientoLocal.js";
import { normalizarTexto } from "./texto.js";
import { validarVencimientos } from "./fechasVencimiento.js";

//======================VARIABLES=====================================
let idVehiculoEnEdicion = null;
let claveGuardadoReferencia = "vehiculos";
let plantillaBloqueExtra = null;

//=============================ELEMENTOS====================================
export function obtenerElementosFormularioVehiculo() {
    const seccionFormulario = document.getElementById("agregar-vehiculo");
    let tituloSeccion = null;
    if (seccionFormulario) {
        tituloSeccion = seccionFormulario.querySelector(".titulo-principal");
    }

    let formulario = document.getElementById("formulario-vehiculo-completo");
    if (!formulario && seccionFormulario) {
        formulario = seccionFormulario.querySelector("form");
    }

    let tarjetaMasDoc = null;
    if (seccionFormulario) {
        tarjetaMasDoc = seccionFormulario.querySelector(".tarjeta-mas-documentacion");
    }

    const botonGuardar =
        document.getElementById("boton-agregar-vehiculo") ||
        document.getElementById("boton-agregar-vehículo") ||
        document.getElementById("boton-guardar-vehiculo");

    return {
        seccionFormulario: seccionFormulario,
        formulario: formulario,
        tituloSeccion: tituloSeccion,
        campoPatente: document.getElementById("patenteAuto"),
        selectTitularidad: document.getElementById("titularidadAuto"),
        selectEstadoUnidad: document.getElementById("estadounidad") || document.getElementById("estadoUnidad"),
        campoMarcaModelo: document.getElementById("marcaAuto"),
        campoCantidadPasajeros: document.getElementById("cantidadPasajerosAuto"),
        campoKilometraje: document.getElementById("kilometrajeActualAuto"),
        campoDescripcion: document.getElementById("descripcionVehiculo"),
        vencimientoItv: document.getElementById("fechaVencimientoItv"),
        archivoItv: document.getElementById("archivoItv"),
        vencimientoSeguro: document.getElementById("fechaVencimientoSeguro"),
        archivoSeguro: document.getElementById("archivoSeguro"),
        archivoTarjeta: document.getElementById("archivoTarjeta") || document.getElementById("archivoTarjetaVehiculo"),
        tarjetaMasDocumentacion: tarjetaMasDoc,
        botonAgregarDoc:
            document.getElementById("boton-agregar-documentacion") ||
            document.getElementById("boton-agregar-documentacion-extra"),
        botonGuardar: botonGuardar,
        botonCancelar: document.getElementById("boton-cancelar") || document.getElementById("boton-cancelar-vehiculo"),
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
function normalizarPatente(patente) {
    return String(patente || "")
        .toUpperCase()
        .replace(/\s+/g, " ")
        .trim();
}

function limpiarPatenteClave(patente) {
    return String(patente || "")
        .replace(/[^A-Za-z0-9]/g, "")
        .toUpperCase();
}

function validacionDatosVehiculo(listaVehiculos, datosGenerales, idEdicion) {
    const patenteNueva = limpiarPatenteClave(datosGenerales && datosGenerales.patente);
    const marcaNueva = normalizarTexto((datosGenerales && datosGenerales.marcaModelo) || "");

    if (!patenteNueva) {
        return "Ingresá la patente del vehículo.";
    }
    if (!marcaNueva) {
        return "Ingresá la marca y modelo del vehículo.";
    }

    for (let i = 0; i < listaVehiculos.length; i++) {
        const vehiculo = listaVehiculos[i] || {};
        if (idEdicion !== null && String(vehiculo.id) === String(idEdicion)) {
            continue;
        }
        const generalesExistentes = vehiculo.datosGenerales || {};
        const patenteExistente = limpiarPatenteClave(
            vehiculo.patente || generalesExistentes.patente
        );
        if (patenteExistente && patenteExistente === patenteNueva) {
            return "Ya existe un vehículo con esa patente.";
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
            if (
                normalizarTexto(opcion.value) === objetivo ||
                normalizarTexto(opcion.textContent) === objetivo ||
                normalizarTexto(opcion.textContent).indexOf(objetivo) === 0
            ) {
                selector.value = opcion.value;
                return;
            }
        }
    }
    if (valorPorDefecto !== undefined) {
        selector.value = valorPorDefecto;
    }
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
        elementos.archivoItv,
        elementos.archivoSeguro,
        elementos.archivoTarjeta,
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
        const bloqueInicial = tarjeta.querySelector(".campos-formulario-vehiculo");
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

    const bloquesActuales = tarjeta.querySelectorAll(".campos-formulario-vehiculo");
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

function obtenerDocumentacionAdicionalPrevia(vehiculoPrevio) {
    if (!vehiculoPrevio) return [];
    if (Array.isArray(vehiculoPrevio.documentacionAdicional)) {
        return vehiculoPrevio.documentacionAdicional;
    }
    if (vehiculoPrevio.documentacion && Array.isArray(vehiculoPrevio.documentacion.documentacionAdicional)) {
        return vehiculoPrevio.documentacion.documentacionAdicional;
    }
    return [];
}

function recolectarDocumentacionVehiculo(elementos, vehiculoPrevio) {
    const docPrevia = (vehiculoPrevio && vehiculoPrevio.documentacion) || {};
    const itvPrevio = docPrevia.itv || {};
    const seguroPrevio = docPrevia.seguro || {};
    const tarjetaPrevio = docPrevia.tarjetaVehiculo || {};

    const extraPrevioLista = obtenerDocumentacionAdicionalPrevia(vehiculoPrevio);
    const extraRecolectado = [];

    const bloques = elementos.tarjetaMasDocumentacion
        ? elementos.tarjetaMasDocumentacion.querySelectorAll(".campos-formulario-vehiculo")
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
                fechaVencimiento: fecha || null,
                archivo: archivo,
            });
        }
    }

    const fechaItv = elementos.vencimientoItv ? elementos.vencimientoItv.value : "";
    const archivoItv = leerNombreArchivo(elementos.archivoItv, itvPrevio.archivo);

    const fechaSeguro = elementos.vencimientoSeguro ? elementos.vencimientoSeguro.value : "";
    const archivoSeguro = leerNombreArchivo(elementos.archivoSeguro, seguroPrevio.archivo);

    const archivoTarjeta = leerNombreArchivo(elementos.archivoTarjeta, tarjetaPrevio.archivo);

    return {
        documentacion: {
            itv: {
                fechaVencimiento: fechaItv,
                archivo: archivoItv,
                estado: itvPrevio.estado || "Vigente",
            },
            seguro: {
                fechaVencimiento: fechaSeguro,
                archivo: archivoSeguro,
                estado: seguroPrevio.estado || "Vigente",
            },
            tarjetaVehiculo: {
                archivo: archivoTarjeta,
                estado: tarjetaPrevio.estado || "Vigente",
            },
        },
        documentacionAdicional: extraRecolectado,
    };
}

//==================================ESTADO FORMULARIO========================================
export function limpiarFormularioVehiculo() {
    const elementos = obtenerElementosFormularioVehiculo();
    idVehiculoEnEdicion = null;

    if (elementos.formulario) {
        elementos.formulario.reset();
        desactivarRequiredFormulario(elementos.formulario);
    }
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Agregar nuevo vehículo";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Agregar vehículo";

    limpiarEstadosArchivosFijos(elementos);
    resetearDocsExtra(elementos.tarjetaMasDocumentacion, []);
}

export function cargarVehiculoEnFormulario(vehiculo) {
    if (!vehiculo) return;

    const elementos = obtenerElementosFormularioVehiculo();
    desactivarRequiredFormulario(elementos.formulario);

    const generales = vehiculo.datosGenerales || {};
    const doc = vehiculo.documentacion || {};
    const itv = doc.itv || {};
    const seguro = doc.seguro || {};
    const tarjeta = doc.tarjetaVehiculo || {};
    const extras = obtenerDocumentacionAdicionalPrevia(vehiculo);

    idVehiculoEnEdicion = vehiculo.id;
    if (elementos.tituloSeccion) elementos.tituloSeccion.textContent = "Editar vehículo";
    if (elementos.botonGuardar) elementos.botonGuardar.textContent = "Actualizar vehículo";

    if (elementos.campoPatente) {
        elementos.campoPatente.value = generales.patente || vehiculo.patente || "";
    }
    seleccionarOpcionCombo(
        elementos.selectTitularidad,
        generales.titularidad || vehiculo.titularidad || "",
        "Propio del chofer"
    );
    seleccionarOpcionCombo(
        elementos.selectEstadoUnidad,
        generales.estadoUnidad || vehiculo.estadoUnidad || "",
        "Activo"
    );
    if (elementos.campoMarcaModelo) {
        elementos.campoMarcaModelo.value = generales.marcaModelo || vehiculo.marcaModelo || "";
    }
    if (elementos.campoCantidadPasajeros) {
        const pasajeros = generales.cantidadPasajeros !== undefined ? generales.cantidadPasajeros : vehiculo.cantidadPasajeros;
        elementos.campoCantidadPasajeros.value = pasajeros !== undefined && pasajeros !== null ? String(pasajeros) : "";
    }
    if (elementos.campoKilometraje) {
        const km = generales.kilometrajeActual !== undefined ? generales.kilometrajeActual : vehiculo.kilometrajeActual;
        elementos.campoKilometraje.value = km !== undefined && km !== null ? String(km) : "";
    }
    if (elementos.campoDescripcion) {
        elementos.campoDescripcion.value = generales.descripcion || vehiculo.descripcion || "";
    }

    if (elementos.vencimientoItv) elementos.vencimientoItv.value = itv.fechaVencimiento || "";
    if (elementos.vencimientoSeguro) elementos.vencimientoSeguro.value = seguro.fechaVencimiento || "";

    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoItv, itv.archivo || "");
    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoSeguro, seguro.archivo || "");
    mostrarArchivoGuardadoEnEtiqueta(elementos.archivoTarjeta, tarjeta.archivo || "");

    resetearDocsExtra(elementos.tarjetaMasDocumentacion, extras);
}

export function limpiarSiEraVehiculoEnEdicion(idRegistro) {
    if (idVehiculoEnEdicion !== null && String(idVehiculoEnEdicion) === String(idRegistro)) {
        limpiarFormularioVehiculo();
    }
}

//==================================INICIALIZACIÓN========================================
export function inicializarFormularioVehiculo(opciones) {
    const config = opciones || {};
    claveGuardadoReferencia = config.claveGuardado || config.claveStorage || "vehiculos";

    const elementos = obtenerElementosFormularioVehiculo();
    desactivarRequiredFormulario(elementos.formulario);
    resetearDocsExtra(elementos.tarjetaMasDocumentacion, []);

    if (elementos.botonAgregarDoc && elementos.tarjetaMasDocumentacion) {
        elementos.botonAgregarDoc.addEventListener("click", () => {
            agregarDocExtra(elementos.tarjetaMasDocumentacion, null);
        });
    }

    if (elementos.botonCancelar) {
        elementos.botonCancelar.addEventListener("click", limpiarFormularioVehiculo);
    }

    if (!elementos.formulario) return;

    elementos.formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const listaVehiculos = obtenerListaAlmacenada(claveGuardadoReferencia, "vehiculos");
        let vehiculoPrevio = null;
        if (idVehiculoEnEdicion !== null) {
            for (let i = 0; i < listaVehiculos.length; i++) {
                if (listaVehiculos[i] && String(listaVehiculos[i].id) === String(idVehiculoEnEdicion)) {
                    vehiculoPrevio = listaVehiculos[i];
                    break;
                }
            }
        }

        const datosGenerales = {
            patente: normalizarPatente(elementos.campoPatente ? elementos.campoPatente.value : ""),
            titularidad: elementos.selectTitularidad ? elementos.selectTitularidad.value : "Propio del chofer",
            estadoUnidad: elementos.selectEstadoUnidad ? elementos.selectEstadoUnidad.value : "Activo",
            marcaModelo: elementos.campoMarcaModelo ? elementos.campoMarcaModelo.value.trim() : "",
            cantidadPasajeros: Number(elementos.campoCantidadPasajeros ? elementos.campoCantidadPasajeros.value : 0) || 0,
            kilometrajeActual: Number(elementos.campoKilometraje ? elementos.campoKilometraje.value : 0) || 0,
            descripcion: elementos.campoDescripcion ? elementos.campoDescripcion.value.trim() : "",
        };

        const errorValidacion = validacionDatosVehiculo(listaVehiculos, datosGenerales, idVehiculoEnEdicion);
        if (errorValidacion) {
            alert(errorValidacion);
            return;
        }

        const docArmada = recolectarDocumentacionVehiculo(elementos, vehiculoPrevio);

        const itemsVencimiento = [
            {
                etiqueta: "ITV/VTV",
                fechaVencimiento: docArmada.documentacion.itv.fechaVencimiento,
            },
            {
                etiqueta: "Póliza de seguro",
                fechaVencimiento: docArmada.documentacion.seguro.fechaVencimiento,
            },
        ];
        for (let i = 0; i < docArmada.documentacionAdicional.length; i++) {
            const extra = docArmada.documentacionAdicional[i];
            itemsVencimiento.push({
                etiqueta: extra.nombre || "Documentación adicional",
                fechaVencimiento: extra.fechaVencimiento,
            });
        }

        const alertasVencimiento = validarVencimientos(itemsVencimiento);
        if (alertasVencimiento.length > 0) {
            const lineas = alertasVencimiento.map((a) => "- " + a.texto).join("\n");
            const confirmar = confirm("Atención con la documentación:\n" + lineas + "\n\n¿Querés guardar igual?");
            if (!confirmar) return;
        }

        const registroVehiculo = {
            datosGenerales: datosGenerales,
            documentacion: docArmada.documentacion,
            documentacionAdicional: docArmada.documentacionAdicional,
        };

        let mensajeConfirmacion = "El vehículo se agregó correctamente.";
        const nuevaLista = [];

        if (idVehiculoEnEdicion !== null) {
            mensajeConfirmacion = "El vehículo se actualizó correctamente.";
            for (let i = 0; i < listaVehiculos.length; i++) {
                const vehiculo = listaVehiculos[i];
                if (vehiculo && String(vehiculo.id) === String(idVehiculoEnEdicion)) {
                    nuevaLista.push(Object.assign({}, vehiculo, registroVehiculo));
                } else {
                    nuevaLista.push(vehiculo);
                }
            }
        } else {
            let maxId = 0;
            for (let i = 0; i < listaVehiculos.length; i++) {
                const n = Number(listaVehiculos[i] && listaVehiculos[i].id) || 0;
                if (n > maxId) maxId = n;
            }
            for (let i = 0; i < listaVehiculos.length; i++) {
                nuevaLista.push(listaVehiculos[i]);
            }
            nuevaLista.push(Object.assign({ id: maxId + 1 }, registroVehiculo));
        }

        guardarEnAlmacenamiento(claveGuardadoReferencia, nuevaLista);
        limpiarFormularioVehiculo();
        alert(mensajeConfirmacion);

        if (typeof config.alGuardar === "function") {
            config.alGuardar(nuevaLista);
        }
    });
}
