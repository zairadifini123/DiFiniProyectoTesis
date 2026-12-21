//------IMPORTACIONES--------
import { cargarInicialJson, sincronizarJsonConStorage, guardarEnStorage, leerGuardado } from "./modulos/almacenamientoLocal.js";
import { URL_CHOFERES, URL_USUARIOS, URL_DOCUMENTACION_PROPIA } from "./config.js";
import { rellenarCombos } from "./modulos/rellenarCombos.js";
import { inicializarAccionesTabla } from "./modulos/accionesTabla.js";
import { normalizarTexto } from "./modulos/texto.js";
import { obtenerSesionActual } from "./modulos/inicializarVistaComun.js";
import { renderizarFilaVaciaTabla, renderizarEtiquetaEstado, crearCeldaAccionesComun } from "./modulos/renderizarTablaComun.js";
import { alternarSecciones, actualizarEstadoBotones } from "./modulos/navegacionSecciones.js";
import { aplicarFiltroRoles } from "./modulos/filtrosRoles.js";

//------------VARIABLES-----------------------
const CLAVE_CHOFERES = "choferes";
const CLAVE_USUARIOS = "usuarios";
const CLAVE_DOCUMENTACION_PROPIA = "documentacionPropia";

const seccionesIndex = ["mi-cuenta", "usuarios-y-permisos"];
const botonesIndex = ".subpestanas [data-seccion]";

let usuariosCargados = [];
let choferesCargados = [];
let documentacionCargada = [];
let idUsuarioEnEdicion = null;

//=====================NAVEGACION DE SUBPESTAÑAS (MI CUENTA Y USUARIOS Y PERMISOS)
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

//Valida que el rol sea administrador
function esAdministrador() {
    const sesion = obtenerSesionActual();
    return Boolean(sesion && normalizarTexto(sesion.rol) === "administrador");
}

//------------CARGA DE DATOS: Los obtiene desde el json ------------------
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

//============================================
// SECCIÓN: MI CUENTA 
//============================================

//=======================ZONA DOCUMENTACION PREDETERMINADA DE LA EMPRESA===============================0

// Se asegura de que cualquier nombre o ruta de archivo del JSON apunte correctamente a la carpeta de enlaces.
function normalizarRutaArchivo(archivo) {
    if (!archivo) return "#";
    if (archivo.startsWith("./") || archivo.startsWith("../") || archivo.startsWith("http")) {
        return archivo;
    }
    return `./recursos/enlaces/${archivo}`;
}

// Dibuja en pantalla la lista de documentos guardados dentro del contenedor de HTML
function renderizarDocumentacionGuardada(lista) {
    const contenedor = document.getElementById("documentacion-guardada");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    // Recorre el arreglo, si no hay nada pinta un mensaje y si lo hay arma cada ítem
    if (!Array.isArray(lista) || lista.length === 0) {
        contenedor.innerHTML = `<p class="subdescripcion-seccion">No hay documentación guardada.</p>`;
        return;
    }

    // Para cada elemento de la lista se crea un ítem con el nombre, la ruta y el botón de borrar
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

// Crea una nueva fila para agregar otra documentación, no repite id sino que usa name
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

// Deja el formulario de documentación limpio y en su estado inicial después de guardar los archivos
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

// Si se aprieta el botón "+ Agregar otra documentación" llama al método para que se cree otra fila
function inicializarBotonAgregarDocumentacion(contenedorFilas) {
    const botonAgregarFila = document.getElementById("boton-agregar-documentacion");
    if (!botonAgregarFila || !contenedorFilas) return;

    botonAgregarFila.addEventListener("click", () => {
        contenedorFilas.appendChild(crearFilaFormularioDocumentacion());
    });
}

// Si se aprieta el botón de eliminar doc la busca, pregunta si se quiere eliminar y la saca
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

// Captura el envío del formulario, recolecta todos los documentos cargados en las filas y los guarda
function inicializarFormularioDocumentacion(contenedorFilas) {
    const formulario = document.getElementById("formulario-documentacion");
    if (!formulario || !contenedorFilas) return;

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const bloques = contenedorFilas.querySelectorAll(".campos-formulario");

        // Calcula el próximo ID para no repetirlo, le suma 1 al mayor existente
        let siguienteId = documentacionCargada.length > 0
            ? Math.max(...documentacionCargada.map((d) => Number(d.id) || 0)) + 1
            : 1;

        // Recorre las filas y guarda el nombre y archivo de cada documentación
        for (let i = 0; i < bloques.length; i++) {
            const bloque = bloques[i];
            const campoNombre = bloque.querySelector("input[name='nombre-documentacion']");
            const campoArchivo = bloque.querySelector("input[name='archivo-documentacion']");

            const nombreDoc = (campoNombre?.value || "").trim();
            const archivoSeleccionado = campoArchivo?.files?.[0];
            if (!nombreDoc) continue;

            // Guarda solo el nombre limpio (listo para futura BD)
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

        // Guarda en storage y actualiza la vista
        guardarEnStorage(CLAVE_DOCUMENTACION_PROPIA, documentacionCargada);
        renderizarDocumentacionGuardada(documentacionCargada);
        resetearFilasDocumentacion();
    });
}

// Se encarga de traer los datos iniciales, dibujarlos en pantalla y activar los eventos
async function inicializarDocumentacionPredeterminada() {
    const contenedorFilas = document.getElementById("contenedor-filas-documentacion");

    documentacionCargada = await cargarDocumentacionPropia();
    renderizarDocumentacionGuardada(documentacionCargada);

    inicializarBotonAgregarDocumentacion(contenedorFilas);
    inicializarBorradoDocumentacion();
    inicializarFormularioDocumentacion(contenedorFilas);
}

//============================================
// SECCIÓN: USUARIOS Y PERMISOS
//============================================

//====================ZONA FORMULARIO============================

//Busca un chofer por su nombre completo dentro de choferesCargados y devuelve su id numérico
function obtenerChoferIdPorNombre(nombreCompleto) {
    const nombreBuscado = normalizarTexto(nombreCompleto);
    const encontrado = choferesCargados.find((ch) => {
        const nombre = `${ch.nombre || ch.datosPersonales?.nombre || ""} ${ch.apellido || ch.datosPersonales?.apellido || ""}`.trim();
        return normalizarTexto(nombre) === nombreBuscado;
    });
    return encontrado ? (encontrado.id ?? null) : null;
}

// Centraliza los elementos del formulario para no repetir getElementById en cada función
function obtenerElementosFormularioUsuarios() {
    return {
        formulario: document.getElementById("formulario-roles"),
        selectRol: document.getElementById("rol-sistema"),
        selectChofer: document.getElementById("seleccionar-chofer"),
        campoNombre: document.getElementById("nombre-completo"),
        campoUsuario: document.getElementById("nombre-usuario"),
        campoContrasena: document.getElementById("contrasena-inicial"),
        selectEstado: document.getElementById("estado-cuenta"),
        botonGuardar: document.getElementById("boton-guardar-cuenta"),
        botonCancelar: document.getElementById("boton-cancelar-cuenta"),
    };
}

//------------------------COMBO-------------------------------------
//Muestra u oculta el combo de chofer dependiendo del rol elegido en #rol-sistema.
function alternarCampoChoferPorRol() {
    const { selectRol, selectChofer } = obtenerElementosFormularioUsuarios();
    const contenedorChofer = selectChofer ? selectChofer.closest(".campo-individual") : null;

    if (!selectRol || !selectChofer || !contenedorChofer) return;

    const esChofer = normalizarTexto(selectRol.value) === "chofer";
    contenedorChofer.hidden = !esChofer;
    selectChofer.required = esChofer;

    if (!esChofer) {
        selectChofer.value = "";
    }
}

//Obtiene los dos combos y campos y controla cuando se ve uno y otro usando alternarCampoChoferPorRol
function inicializarEventosCombosUsuarios() {
    const { selectRol, selectChofer, campoNombre, campoUsuario } = obtenerElementosFormularioUsuarios();

    // Muestra u oculta el combo de chofer según el rol elegido
    if (selectRol) {
        selectRol.addEventListener("change", alternarCampoChoferPorRol);
        alternarCampoChoferPorRol();
    }

    // Autocompleta nombre completo y usuario sugerido al elegir un chofer
    if (selectChofer) {
        selectChofer.addEventListener("change", () => {
            const nombreSeleccionado = selectChofer.value;
            if (!nombreSeleccionado) return;

            if (campoNombre) campoNombre.value = nombreSeleccionado;
            if (campoUsuario) {
                campoUsuario.value = normalizarTexto(nombreSeleccionado).replace(/\s+/g, "");
            }
        });
    }
}

//LIMPIEZA FORMULARIO: Deja el formulario limpio y vuelve al modo de creación de cuenta nueva.
function limpiarFormularioUsuarios() {
    const { formulario, botonGuardar } = obtenerElementosFormularioUsuarios();

    idUsuarioEnEdicion = null;
    if (formulario) formulario.reset();
    if (botonGuardar) botonGuardar.textContent = "Guardar cuenta";
    alternarCampoChoferPorRol();
}

//------------LECTURA Y GUARDADO DE CUENTA---------------------
//Lee los valores actuales de todos los campos del formulario de usuarios, los normaliza y devuelve un objeto limpio listo para guardar o actualizar.
function obtenerDatosFormularioCuenta() {
    const {
        selectRol,
        selectChofer,
        campoNombre,
        campoUsuario,
        campoContrasena,
        selectEstado,
    } = obtenerElementosFormularioUsuarios();

    const esChofer = normalizarTexto(selectRol?.value) === "chofer";
    const rolTexto = esChofer ? "Chofer" : (selectRol?.value || "");

    return {
        nombreCompleto: (campoNombre?.value || "").trim(),
        nombreUsuario: (campoUsuario?.value || "").trim().toLowerCase(),
        contrasena: campoContrasena?.value || "",
        rol: rolTexto,
        estado: selectEstado?.value || "Activo",
        choferId: esChofer ? obtenerChoferIdPorNombre(selectChofer?.value) : null,
    };
}

// Crea un ID correlativo y agrega una cuenta nueva a usuariosCargados
function crearNuevaCuenta(datosCuenta) {
    const nuevoId = usuariosCargados.length > 0
        ? Math.max(...usuariosCargados.map((u) => Number(u.id) || 0)) + 1
        : 1;

    usuariosCargados.push({
        id: nuevoId,
        ...datosCuenta,
    });
}

//========================TABLA DE USUARIOS GUARDADOS=================================00

// Dibuja todas las filas de cuentas registradas dentro del tbody del html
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

//------------COORDINADORA FORMULARIO USUARIOS-----------------
async function inicializarFormularioUsuarios() {
    choferesCargados = await cargarDatosChoferes();

    rellenarCombos(
        "#seleccionar-chofer, .js-combo-choferes",
        choferesCargados,
        (ch) => `${ch.nombre || ch.datosPersonales?.nombre || ""} ${ch.apellido || ch.datosPersonales?.apellido || ""}`.trim(),
        "Seleccionar chofer",
        ""
    );

    inicializarEventosCombosUsuarios();
    inicializarEnvioFormularioUsuarios();
}

//------------------ACCIONES DE LA TABLA------------------
//VER MAS: Abre una ventana con el detalle de cada usuario
function verUsuario(usuario) {
    if (!usuario) return;

    const detalle = [
        `Nombre completo: ${usuario.nombreCompleto || "-"}`,
        `Usuario: ${usuario.nombreUsuario || "-"}`,
        `Contraseña: ${usuario.contrasena || "-"}`,
        `Rol: ${usuario.rol || "-"}`,
        `Estado: ${usuario.estado || "Activo"}`,
        usuario.choferId ? `ID de chofer vinculado: ${usuario.choferId}` : null,
    ].filter(Boolean).join("\n");

    alert(`DETALLE DE LA CUENTA\n\n${detalle}`);
}

//EDITAR: Se abre el formulario para editarlo (Tambien aparecen los botones de guardar y cancelar)
function editarUsuario(usuario) {
    if (!usuario) return;

    const selectRol = document.getElementById("rol-sistema");
    const selectChofer = document.getElementById("seleccionar-chofer");
    const campoNombre = document.getElementById("nombre-completo");
    const campoUsuario = document.getElementById("nombre-usuario");
    const campoContrasena = document.getElementById("contrasena-inicial");
    const selectEstado = document.getElementById("estado-cuenta");
    const botonGuardar = document.getElementById("boton-guardar-cuenta");

    idUsuarioEnEdicion = usuario.id;

    if (selectRol) {
        selectRol.value = normalizarTexto(usuario.rol) === "chofer" ? "chofer" : usuario.rol;
        alternarCampoChoferPorRol();
    }

    if (selectChofer && normalizarTexto(usuario.rol) === "chofer") {
        selectChofer.value = usuario.nombreCompleto || "";
    }

    if (campoNombre) campoNombre.value = usuario.nombreCompleto || "";
    if (campoUsuario) campoUsuario.value = usuario.nombreUsuario || "";
    if (campoContrasena) campoContrasena.value = usuario.contrasena || "";
    if (selectEstado) selectEstado.value = usuario.estado || "Activo";
    if (botonGuardar) botonGuardar.textContent = "Actualizar cuenta";

    document.getElementById("formulario-roles")?.scrollIntoView({ behavior: "smooth" });
    campoNombre?.focus();
}


//ACTUALIZAR CUENTA EXISTENTE: Actualiza una cuenta existente en usuariosCargados según idUsuarioEnEdicion
function actualizarCuentaExistente(datosCuenta) {
    const indice = usuariosCargados.findIndex((u) => String(u.id) === String(idUsuarioEnEdicion));
    if (indice === -1) return;

    usuariosCargados[indice] = {
        ...usuariosCargados[indice],
        ...datosCuenta,
    };
}
// CANCELAR: Limpia el formulario y sale de edición
function inicializarBotonCancelarCuenta() {
    const { formulario, botonCancelar } = obtenerElementosFormularioUsuarios();
    if (!botonCancelar || !formulario) return;

    botonCancelar.addEventListener("click", limpiarFormularioUsuarios);
}

//GUARDAR ACTUALIZACIÓN: Actualiza los datos 
function inicializarBotonGuardarCuenta() {
    const { formulario } = obtenerElementosFormularioUsuarios();
    if (!formulario) return;

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const datosCuenta = obtenerDatosFormularioCuenta();

        if (idUsuarioEnEdicion !== null) {
            actualizarCuentaExistente(datosCuenta);
        } else {
            crearNuevaCuenta(datosCuenta);
        }

        guardarEnStorage(CLAVE_USUARIOS, usuariosCargados);
        renderizarTablaUsuarios(usuariosCargados);
        limpiarFormularioUsuarios();
    });
}

//Coordina los botones de cancelar y guardar
function inicializarEnvioFormularioUsuarios() {
    inicializarBotonCancelarCuenta();
    inicializarBotonGuardarCuenta();
}

//ELIMINAR: Muestra el mensaje y saca el usuario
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

    if (idUsuarioEnEdicion !== null && String(idUsuarioEnEdicion) === String(idRegistro)) {
        limpiarFormularioUsuarios();
    }

    usuariosCargados = usuariosCargados.filter((u) => String(u.id) !== String(idRegistro));
    guardarEnStorage(CLAVE_USUARIOS, usuariosCargados);
    renderizarTablaUsuarios(usuariosCargados);
}

//Conecta el menú desplegable (⋮) de la tabla de usuarios con el módulo genérico accionesTabla.js, 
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
    await inicializarFormularioUsuarios();

    usuariosCargados = await cargarDatosUsuarios();
    renderizarTablaUsuarios(usuariosCargados);
});