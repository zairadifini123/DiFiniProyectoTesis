//====================IMPORTACIONES==============================
import { cargarInicialJson, sincronizarJsonConAlmacenamiento, guardarEnAlmacenamiento, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_CHOFERES, URL_USUARIOS, URL_DOCUMENTACION_PROPIA } from "./config.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { normalizarTexto } from "./modulos/texto.js";
import { obtenerSesionActual } from "./modulos/inicializarVistaComun.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { alternarSecciones, actualizarEstadoBotones } from "./modulos/navegacionSecciones.js";
import { aplicarFiltroRoles } from "./modulos/filtrosRoles.js";
import {
    inicializarFormularioUsuarios,
    cargarUsuarioEnFormulario,
    limpiarSiEraUsuarioEnEdicion,
} from "./modulos/formularioUsuarios.js";

//======================VARIABLES=====================================
const CLAVE_CHOFERES = "choferes";
const CLAVE_USUARIOS = "usuarios";
const CLAVE_DOCUMENTACION_PROPIA = "documentacionPropia";

const seccionesIndex = ["mi-cuenta", "usuarios-y-permisos"];
const botonesIndex = ".subpestanas [data-seccion]";

let usuariosCargados = [];
let choferesCargados = [];
let documentacionCargada = [];
let temporizadorMensajeUsuario = null;

//=============================MENSAJES====================================
function mostrarMensajeUsuario(texto, tipo = "exito") {
    const contenedor = document.getElementById("mensaje-usuario") || document.getElementById("alertas-usuario");
    if (!contenedor) {
        alert(texto);
        return;
    }

    contenedor.textContent = texto;
    contenedor.className = "mensaje-estado mensaje-" + tipo;
    contenedor.hidden = false;

    if (temporizadorMensajeUsuario) {
        clearTimeout(temporizadorMensajeUsuario);
    }
    temporizadorMensajeUsuario = setTimeout(() => {
        contenedor.textContent = "";
        contenedor.hidden = true;
    }, 4000);
}

//=============================NAVEGACION====================================
function extraerListaUsuarios(datos) {
    if (Array.isArray(datos)) {
        return datos;
    }
    if (datos && Array.isArray(datos.usuarios)) {
        return datos.usuarios;
    }
    return [];
}

function mostrarSeccionIndex(idSeccionActiva) {
    if (!idSeccionActiva) return;

    alternarSecciones(idSeccionActiva, seccionesIndex);
    actualizarEstadoBotones(botonesIndex, idSeccionActiva);

    for (let i = 0; i < seccionesIndex.length; i++) {
        const idSeccion = seccionesIndex[i];
        const elemento = document.getElementById(idSeccion);
        if (!elemento) continue;
        elemento.hidden = (idSeccion !== idSeccionActiva);
    }

    aplicarFiltroRoles();

    if (idSeccionActiva === "usuarios-y-permisos") {
        usuariosCargados = extraerListaUsuarios(leerGuardado(CLAVE_USUARIOS));
        renderizarTablaUsuarios(usuariosCargados);
    }
}

function inicializarNavegacionAdmin() {
    mostrarSeccionIndex("mi-cuenta");

    const botonesSeccion = document.querySelectorAll(botonesIndex);
    for (let i = 0; i < botonesSeccion.length; i++) {
        const boton = botonesSeccion[i];
        boton.addEventListener("click", (evento) => {
            evento.preventDefault();
            if (boton.dataset && boton.dataset.seccion) {
                mostrarSeccionIndex(boton.dataset.seccion);
            }
        });
    }
}

function esAdministrador() {
    const sesion = obtenerSesionActual();
    if (!sesion) return false;
    return normalizarTexto(sesion.rol) === "administrador";
}

//====================================CARGA DE DATOS============================
async function cargarDatosChoferes() {
    await cargarInicialJson(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    const choferes = await sincronizarJsonConAlmacenamiento(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    if (Array.isArray(choferes)) return choferes;
    return [];
}

async function cargarDatosUsuarios() {
    await cargarInicialJson(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    const usuarios = await sincronizarJsonConAlmacenamiento(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    return extraerListaUsuarios(usuarios);
}

async function cargarDocumentacionPropia() {
    await cargarInicialJson(CLAVE_DOCUMENTACION_PROPIA, URL_DOCUMENTACION_PROPIA, null);
    const lista = await sincronizarJsonConAlmacenamiento(CLAVE_DOCUMENTACION_PROPIA, URL_DOCUMENTACION_PROPIA, null);
    if (Array.isArray(lista)) return lista;
    return [];
}

//==================================DOCUMENTACION PREDETERMINADA========================================
function normalizarRutaArchivo(archivo) {
    if (!archivo) return "#";
    if (archivo.startsWith("./") || archivo.startsWith("../") || archivo.startsWith("http")) {
        return archivo;
    }
    return "./recursos/enlaces/" + archivo;
}

function renderizarDocumentacionGuardada(lista) {
    const contenedor = document.getElementById("documentacion-guardada");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (!Array.isArray(lista) || lista.length === 0) {
        contenedor.innerHTML = '<p class="subdescripcion-seccion">No hay documentación guardada.</p>';
        return;
    }

    for (let i = 0; i < lista.length; i++) {
        const doc = lista[i];
        if (!doc) continue;

        let idDoc = "";
        if (doc.id !== undefined && doc.id !== null) {
            idDoc = String(doc.id);
        }
        const fila = document.createElement("div");
        fila.className = "item-documentacion";
        fila.dataset.id = idDoc;

        const rutaArchivo = normalizarRutaArchivo(doc.archivo);
        const nombreDoc = doc.nombreDocumentacion || "Documento sin nombre";

        fila.innerHTML = `
            <a href="${rutaArchivo}" target="_blank" rel="noopener" class="item-documentacion-enlace">
                ${nombreDoc}
            </a>
            <button type="button" class="boton-secundario" data-accion="borrar-doc" data-id="${idDoc}">
                Borrar
            </button>
        `;

        contenedor.appendChild(fila);
    }
}

function crearFilaFormularioDocumentacion() {
    const fila = document.createElement("div");
    fila.className = "campos-formulario fila-extra-documentacion";

    fila.innerHTML = `
        <div class="campo-individual">
            <label class="etiqueta-formulario">Nombre de la documentación</label>
            <input type="text" name="nombre-documentacion" class="campo-texto" placeholder="ej: Ficha asistencia OSDE, etc" required>
        </div>

        <div class="campo-individual">
            <label class="etiqueta-formulario">Archivo (PDF, etc)</label>
            <input type="file" name="archivo-documentacion" class="campo-archivo" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" required>
        </div>
    `;

    return fila;
}

function resetearFilasDocumentacion() {
    const formulario = document.getElementById("formulario-documentacion");
    const contenedorFilas = document.getElementById("contenedor-filas-documentacion");
    if (!formulario || !contenedorFilas) return;

    const filasExtra = contenedorFilas.querySelectorAll(".fila-extra-documentacion");
    for (let i = 0; i < filasExtra.length; i++) {
        filasExtra[i].remove();
    }

    formulario.reset();
}

function inicializarBotonAgregarDocumentacion(contenedorFilas) {
    const botonAgregarFila = document.getElementById("boton-agregar-documentacion");
    if (!botonAgregarFila || !contenedorFilas) return;

    botonAgregarFila.addEventListener("click", () => {
        contenedorFilas.appendChild(crearFilaFormularioDocumentacion());
    });
}

function inicializarBorradoDocumentacion() {
    const contenedorGuardada = document.getElementById("documentacion-guardada");
    if (!contenedorGuardada) return;

    contenedorGuardada.addEventListener("click", (evento) => {
        const botonBorrar = evento.target.closest('[data-accion="borrar-doc"]');
        if (!botonBorrar) return;

        const idDoc = botonBorrar.dataset.id;
        let docEncontrado = null;
        for (let i = 0; i < documentacionCargada.length; i++) {
            const item = documentacionCargada[i];
            if (item && String(item.id) === String(idDoc)) {
                docEncontrado = item;
                break;
            }
        }

        const nombreDoc = (docEncontrado && docEncontrado.nombreDocumentacion) || "este documento";
        if (!confirm('¿Deseás borrar "' + nombreDoc + '"?')) return;

        const nuevaLista = [];
        for (let i = 0; i < documentacionCargada.length; i++) {
            const item = documentacionCargada[i];
            if (item && String(item.id) !== String(idDoc)) {
                nuevaLista.push(item);
            }
        }

        documentacionCargada = nuevaLista;
        guardarEnAlmacenamiento(CLAVE_DOCUMENTACION_PROPIA, documentacionCargada);
        renderizarDocumentacionGuardada(documentacionCargada);
    });
}

function inicializarFormularioDocumentacion(contenedorFilas) {
    const formulario = document.getElementById("formulario-documentacion");
    if (!formulario || !contenedorFilas) return;

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const bloques = contenedorFilas.querySelectorAll(".campos-formulario");

        let maxId = 0;
        for (let i = 0; i < documentacionCargada.length; i++) {
            const doc = documentacionCargada[i];
            const numeroId = doc ? Number(doc.id) || 0 : 0;
            if (numeroId > maxId) {
                maxId = numeroId;
            }
        }
        let siguienteId = maxId + 1;

        for (let i = 0; i < bloques.length; i++) {
            const bloque = bloques[i];
            const campoNombre = bloque.querySelector('input[name="nombre-documentacion"]');
            const campoArchivo = bloque.querySelector('input[name="archivo-documentacion"]');

            const valorNombre = campoNombre ? campoNombre.value : "";
            const nombreDoc = valorNombre.trim();
            if (!nombreDoc) continue;

            let nombreArchivo = "planillaPresupuestoPredeterminado.pdf";
            if (campoArchivo && campoArchivo.files && campoArchivo.files[0]) {
                nombreArchivo = campoArchivo.files[0].name;
            }

            documentacionCargada.push({
                id: siguienteId,
                tipoFicha: "Ficha propia de la empresa",
                grupoDocumentacion: "Propia de la empresa",
                nombreDocumentacion: nombreDoc,
                archivo: nombreArchivo,
            });
            siguienteId = siguienteId + 1;
        }

        guardarEnAlmacenamiento(CLAVE_DOCUMENTACION_PROPIA, documentacionCargada);
        renderizarDocumentacionGuardada(documentacionCargada);
        resetearFilasDocumentacion();
    });
}

async function inicializarDocumentacionPredeterminada() {
    const contenedorFilas = document.getElementById("contenedor-filas-documentacion");

    documentacionCargada = await cargarDocumentacionPropia();
    renderizarDocumentacionGuardada(documentacionCargada);

    inicializarBotonAgregarDocumentacion(contenedorFilas);
    inicializarBorradoDocumentacion();
    inicializarFormularioDocumentacion(contenedorFilas);
}

//==================================TABLA DE USUARIOS========================================
function renderizarTablaUsuarios(usuarios) {
    const cuerpoTabla = document.querySelector("#usuarios-y-permisos .cuerpo-tabla");
    if (!cuerpoTabla || !Array.isArray(usuarios)) return;

    cuerpoTabla.innerHTML = "";

    if (usuarios.length === 0) {
        renderizarFilaVaciaTabla(cuerpoTabla, 5, "No hay cuentas registradas.");
        return;
    }

    for (let i = 0; i < usuarios.length; i++) {
        const usuario = usuarios[i] || {};
        const fila = document.createElement("tr");
        fila.className = "filas-datos";
        let idUsuario = "";
        if (usuario.id !== undefined && usuario.id !== null) {
            idUsuario = String(usuario.id);
        }
        fila.dataset.id = idUsuario;

        const nombreCompleto = usuario.nombreCompleto || usuario.nombre || "";
        const nombreUsuario = usuario.nombreUsuario || usuario.usuario || "";
        const rol = usuario.rol || "";
        const estado = usuario.estado || "Activo";

        fila.innerHTML = `
            <td class="celda-datos">${nombreCompleto}</td>
            <td class="celda-datos">${nombreUsuario}</td>
            <td class="celda-datos">${rol}</td>
            <td class="celda-datos">${renderizarEtiquetaEstado(estado)}</td>
        `;

        fila.appendChild(crearCeldaAccionesComun(usuario.id, "idUsuario"));
        cuerpoTabla.appendChild(fila);
    }
}

//========================ACCIONES DE LA TABLA======================================
function verUsuario(usuario) {
    if (!usuario) return;

    const lineas = [
        "Nombre completo: " + (usuario.nombreCompleto || "-"),
        "Usuario: " + (usuario.nombreUsuario || "-"),
        "Rol: " + (usuario.rol || "-"),
        "Estado: " + (usuario.estado || "Activo"),
    ];

    if (usuario.choferId) {
        lineas.push("ID de chofer vinculado: " + usuario.choferId);
    }

    alert("DETALLE DE LA CUENTA\n\n" + lineas.join("\n"));
}

function editarUsuario(usuario) {
    cargarUsuarioEnFormulario(usuario);
}

function eliminarUsuario(usuario, idRegistro) {
    if (!usuario) return;

    const sesionActual = obtenerSesionActual();
    if (sesionActual && String(sesionActual.id) === String(idRegistro)) {
        alert("No podés eliminar tu propia cuenta mientras tenés la sesión iniciada.");
        return;
    }

    const nombre = usuario.nombreCompleto || usuario.nombreUsuario || "este usuario";
    const confirmado = confirm(
        '¿Estás seguro de que deseás eliminar la cuenta de "' + nombre + '" (' + usuario.rol + ')?\nEsta acción no se puede deshacer.'
    );

    if (!confirmado) return;

    limpiarSiEraUsuarioEnEdicion(idRegistro);

    const nuevaLista = [];
    for (let i = 0; i < usuariosCargados.length; i++) {
        const item = usuariosCargados[i];
        if (item && String(item.id) !== String(idRegistro)) {
            nuevaLista.push(item);
        }
    }

    usuariosCargados = nuevaLista;
    guardarEnAlmacenamiento(CLAVE_USUARIOS, usuariosCargados);
    renderizarTablaUsuarios(usuariosCargados);
    mostrarMensajeUsuario('Se eliminó la cuenta de "' + nombre + '".', "aviso");
}

function inicializarAccionesUsuarios() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_USUARIOS,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                usuariosCargados = listaActualizada;
            } else {
                usuariosCargados = extraerListaUsuarios(leerGuardado(CLAVE_USUARIOS));
            }
            renderizarTablaUsuarios(usuariosCargados);
        },
        alVer: verUsuario,
        alEditar: editarUsuario,
        alEliminar: eliminarUsuario
    });
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    if (!esAdministrador()) return;

    inicializarNavegacionAdmin();

    // Mi cuenta (Documentación predeterminada)
    await inicializarDocumentacionPredeterminada();

    // Usuarios y permisos
    inicializarAccionesUsuarios();
    choferesCargados = await cargarDatosChoferes();

    inicializarFormularioUsuarios({
        claveStorage: CLAVE_USUARIOS,
        choferes: choferesCargados,
        alGuardar: (listaActualizada, usuarioGuardado) => {
            const listaAnterior = usuariosCargados;
            usuariosCargados = extraerListaUsuarios(listaActualizada);
            renderizarTablaUsuarios(usuariosCargados);

            const nombreUsuario =
                (usuarioGuardado && (usuarioGuardado.nombreCompleto || usuarioGuardado.nombreUsuario)) || "";
            const eraEdicion =
                usuarioGuardado &&
                usuarioGuardado.id !== undefined &&
                listaAnterior.some((u) => u && String(u.id) === String(usuarioGuardado.id));

            if (nombreUsuario) {
                mostrarMensajeUsuario(
                    eraEdicion
                        ? 'Se actualizó el usuario "' + nombreUsuario + '".'
                        : 'Se añadió el usuario "' + nombreUsuario + '".',
                    "exito"
                );
            } else {
                mostrarMensajeUsuario(
                    usuariosCargados.length > listaAnterior.length
                        ? "Se añadió el usuario correctamente."
                        : "Se actualizó el usuario correctamente.",
                    "exito"
                );
            }
        },
    });

    usuariosCargados = await cargarDatosUsuarios();
    renderizarTablaUsuarios(usuariosCargados);
});
