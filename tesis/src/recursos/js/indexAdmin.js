//====================IMPORTACIONES==============================
import { cargarInicialJson, sincronizarJsonConStorage, guardarEnStorage, leerGuardado } from "./modulos/almacenamientoLocal.js";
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

//=============================NAVEGACION====================================
function mostrarSeccionIndex(idSeccionActiva) {
    alternarSecciones(idSeccionActiva, seccionesIndex);
    actualizarEstadoBotones(botonesIndex, idSeccionActiva);
    aplicarFiltroRoles();

    if (idSeccionActiva === "usuarios-y-permisos") {
        usuariosCargados = leerGuardado(CLAVE_USUARIOS) || [];
        renderizarTablaUsuarios(usuariosCargados);
    }
}

function inicializarNavegacionAdmin() {
    mostrarSeccionIndex("mi-cuenta");

    const botonesSeccion = document.querySelectorAll(botonesIndex);
    for (let i = 0; i < botonesSeccion.length; i++) {
        botonesSeccion[i].addEventListener("click", () => {
            if (botonesSeccion[i].dataset.seccion) {
                mostrarSeccionIndex(botonesSeccion[i].dataset.seccion);
            }
        });
    }
}

function esAdministrador() {
    const sesion = obtenerSesionActual();
    return Boolean(sesion && normalizarTexto(sesion.rol) === "administrador");
}

//====================================CARGA DE DATOS============================
async function cargarDatosChoferes() {
    await cargarInicialJson(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    const choferes = await sincronizarJsonConStorage(CLAVE_CHOFERES, URL_CHOFERES, "choferes");
    return Array.isArray(choferes) ? choferes : [];
}

async function cargarDatosUsuarios() {
    await cargarInicialJson(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    const usuarios = await sincronizarJsonConStorage(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    return Array.isArray(usuarios) ? usuarios : [];
}

async function cargarDocumentacionPropia() {
    await cargarInicialJson(CLAVE_DOCUMENTACION_PROPIA, URL_DOCUMENTACION_PROPIA, null);
    const lista = await sincronizarJsonConStorage(CLAVE_DOCUMENTACION_PROPIA, URL_DOCUMENTACION_PROPIA, null);
    return Array.isArray(lista) ? lista : [];
}

//==================================DOCUMENTACION PREDETERMINADA========================================
function normalizarRutaArchivo(archivo) {
    if (!archivo) return "#";
    if (archivo.startsWith("./") || archivo.startsWith("../") || archivo.startsWith("http")) {
        return archivo;
    }
    return `./recursos/enlaces/${archivo}`;
}

function renderizarDocumentacionGuardada(lista) {
    const contenedor = document.getElementById("documentacion-guardada");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (!Array.isArray(lista) || lista.length === 0) {
        contenedor.innerHTML = `<p class="subdescripcion-seccion">No hay documentación guardada.</p>`;
        return;
    }

    for (let i = 0; i < lista.length; i++) {
        const doc = lista[i];
        const fila = document.createElement("div");
        fila.className = "item-documentacion";
        fila.dataset.id = doc.id ?? "";

        const rutaArchivo = normalizarRutaArchivo(doc.archivo);

        fila.innerHTML = `
            <a href="${rutaArchivo}" target="_blank" rel="noopener" class="item-documentacion-enlace">
                ${doc.nombreDocumentacion || "Documento sin nombre"}
            </a>
            <button type="button" class="boton-secundario" data-accion="borrar-doc" data-id="${doc.id ?? ""}">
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
        const botonBorrar = evento.target.closest("[data-accion='borrar-doc']");
        if (!botonBorrar) return;

        const idDoc = botonBorrar.dataset.id;
        const docEncontrado = documentacionCargada.find((d) => String(d.id) === String(idDoc));
        const nombreDoc = docEncontrado?.nombreDocumentacion || "este documento";

        if (!confirm(`¿Deseás borrar "${nombreDoc}"?`)) return;

        documentacionCargada = documentacionCargada.filter((d) => String(d.id) !== String(idDoc));
        guardarEnStorage(CLAVE_DOCUMENTACION_PROPIA, documentacionCargada);
        renderizarDocumentacionGuardada(documentacionCargada);
    });
}

function inicializarFormularioDocumentacion(contenedorFilas) {
    const formulario = document.getElementById("formulario-documentacion");
    if (!formulario || !contenedorFilas) return;

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const bloques = contenedorFilas.querySelectorAll(".campos-formulario");

        let siguienteId = documentacionCargada.length > 0
            ? Math.max(...documentacionCargada.map((d) => Number(d.id) || 0)) + 1
            : 1;

        for (let i = 0; i < bloques.length; i++) {
            const bloque = bloques[i];
            const campoNombre = bloque.querySelector("input[name='nombre-documentacion']");
            const campoArchivo = bloque.querySelector("input[name='archivo-documentacion']");

            const nombreDoc = (campoNombre?.value || "").trim();
            const archivoSeleccionado = campoArchivo?.files?.[0];
            if (!nombreDoc) continue;

            const nombreArchivo = archivoSeleccionado
                ? archivoSeleccionado.name
                : "planillaPresupuestoPredeterminado.pdf";

            documentacionCargada.push({
                id: siguienteId++,
                tipoFicha: "Ficha propia de la empresa",
                grupoDocumentacion: "Propia de la empresa",
                nombreDocumentacion: nombreDoc,
                archivo: nombreArchivo,
            });
        }

        guardarEnStorage(CLAVE_DOCUMENTACION_PROPIA, documentacionCargada);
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
        fila.dataset.id = usuario.id ?? "";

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

    const detalle = [
        `Nombre completo: ${usuario.nombreCompleto || "-"}`,
        `Usuario: ${usuario.nombreUsuario || "-"}`,
        `Rol: ${usuario.rol || "-"}`,
        `Estado: ${usuario.estado || "Activo"}`,
        usuario.choferId ? `ID de chofer vinculado: ${usuario.choferId}` : null,
    ].filter(Boolean).join("\n");

    alert(`DETALLE DE LA CUENTA\n\n${detalle}`);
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
        `¿Estás seguro de que deseás eliminar la cuenta de "${nombre}" (${usuario.rol})?\nEsta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    limpiarSiEraUsuarioEnEdicion(idRegistro);

    usuariosCargados = usuariosCargados.filter((u) => String(u.id) !== String(idRegistro));
    guardarEnStorage(CLAVE_USUARIOS, usuariosCargados);
    renderizarTablaUsuarios(usuariosCargados);
}

function inicializarAccionesUsuarios() {
    inicializarAccionesTabla({
        claveAlmacenamiento: CLAVE_USUARIOS,
        dibujarTabla: (listaActualizada) => {
            if (Array.isArray(listaActualizada)) {
                usuariosCargados = listaActualizada;
            } else {
                const guardados = leerGuardado(CLAVE_USUARIOS) || [];
                usuariosCargados = Array.isArray(guardados) ? guardados : (guardados.usuarios || []);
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
        alGuardar: (listaActualizada) => {
            usuariosCargados = listaActualizada;
            renderizarTablaUsuarios(usuariosCargados);
        },
    });

    usuariosCargados = await cargarDatosUsuarios();
    renderizarTablaUsuarios(usuariosCargados);
});
