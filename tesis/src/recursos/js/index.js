//------IMPORTACIONES--------
import { obtenerSesionActual } from "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, guardarEnAlmacenamiento } from "./modulos/almacenamientoLocal.js";
import { capitalizarTexto } from "./modulos/texto.js";
import { URL_USUARIOS } from "./config.js";

//------------VARIABLES-----------------------
const CLAVE_USUARIOS = "usuarios";
const CLAVE_SESION = "sesionActual";
let usuariosCargados = [];

//Obtiene los datos cargados en el json de usuarios
async function cargarDatosUsuarios() {
    const usuarios = await cargarInicialJson(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    if (Array.isArray(usuarios)) {
        return usuarios;
    }
    return [];
}

//Busca y devuelve los datos completos del usuario que tiene la sesión iniciada
function obtenerUsuarioActivo() {
    const sesion = obtenerSesionActual();
    if (!sesion) return null;

    for (let i = 0; i < usuariosCargados.length; i++) {
        const usuario = usuariosCargados[i];
        if (usuario && Number(usuario.id) === Number(sesion.id)) {
            return usuario;
        }
    }
    return sesion;
}

//Rellena las etiquetas de la tarjeta con los datos de la sesion encontrada
function rellenarDatosMiSesion() {
    const usuario = obtenerUsuarioActivo();
    if (!usuario) return;

    const datoNombre = document.getElementById("dato-nombre-completo");
    const datoRol = document.getElementById("dato-rol-asignado");
    const datoUsuario = document.getElementById("dato-nombre-usuario");
    const datoContrasena = document.getElementById("dato-contrasena");

    const editableNombre = document.getElementById("editable-nombre-completo");
    const editableUsuario = document.getElementById("editable-nombre-usuario");
    const editableContrasena = document.getElementById("editable-contrasena");

    const contrasenaActual = usuario.contrasena || "";
    let largoMascara = contrasenaActual.length;
    if (largoMascara === 0) {
        largoMascara = 8;
    }

    if (datoNombre) datoNombre.textContent = usuario.nombreCompleto || "";
    if (datoRol) datoRol.textContent = capitalizarTexto(usuario.rol);
    if (datoUsuario) datoUsuario.textContent = usuario.nombreUsuario || "";
    if (datoContrasena) datoContrasena.textContent = "•".repeat(largoMascara);

    if (editableNombre) editableNombre.value = usuario.nombreCompleto || "";
    if (editableUsuario) editableUsuario.value = usuario.nombreUsuario || "";
    if (editableContrasena) editableContrasena.value = contrasenaActual;
}

//LAPIZ DE EDICION: Cambia la tarjeta entre el modo de solo lectura (las etiquetas) y el modo edición (los campos de input que estaban ocultos)
function alternarModoEdicion(enEdicion) {
    const camposPares = [
        ["dato-nombre-completo", "editable-nombre-completo"],
        ["dato-nombre-usuario", "editable-nombre-usuario"],
        ["dato-contrasena", "editable-contrasena"],
    ];

    for (let i = 0; i < camposPares.length; i++) {
        const vistaTexto = document.getElementById(camposPares[i][0]);
        const campoEditable = document.getElementById(camposPares[i][1]);

        if (vistaTexto) vistaTexto.hidden = enEdicion;
        if (campoEditable) campoEditable.hidden = !enEdicion;
    }

    const botonesEdicion = document.getElementById("botones-edicion");
    const botonEditar = document.getElementById("boton-editar-datos");

    if (botonesEdicion) botonesEdicion.hidden = !enEdicion;
    if (botonEditar) botonEditar.hidden = enEdicion;
}

//GUARDAR: Guarda los datos editados
function guardarCambiosMiSesion() {
    const sesion = obtenerSesionActual();
    if (!sesion) return;

    const campoNombre = document.getElementById("editable-nombre-completo");
    const campoUsuario = document.getElementById("editable-nombre-usuario");
    const campoContrasena = document.getElementById("editable-contrasena");

    const valorNombre = campoNombre ? campoNombre.value : "";
    const valorUsuario = campoUsuario ? campoUsuario.value : "";
    const valorContrasena = campoContrasena ? campoContrasena.value : "";

    const nuevoNombre = valorNombre.trim();
    const nuevoUsuario = valorUsuario.trim().toLowerCase();
    const nuevaContrasena = valorContrasena.trim();

    if (!nuevoNombre || !nuevoUsuario || !nuevaContrasena) return;

    let indice = -1;
    for (let i = 0; i < usuariosCargados.length; i++) {
        const usuario = usuariosCargados[i];
        if (usuario && Number(usuario.id) === Number(sesion.id)) {
            indice = i;
            break;
        }
    }

    if (indice !== -1) {
        usuariosCargados[indice].nombreCompleto = nuevoNombre;
        usuariosCargados[indice].nombreUsuario = nuevoUsuario;
        usuariosCargados[indice].contrasena = nuevaContrasena;

        guardarEnAlmacenamiento(CLAVE_USUARIOS, usuariosCargados);
    }

    sesion.nombreCompleto = nuevoNombre;
    sesion.nombreUsuario = nuevoUsuario;
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));

    rellenarDatosMiSesion();
    alternarModoEdicion(false);
}

//Conecta los eventos de clic de los tres botones de la tarjeta "Mi datos de sesión"
function inicializarEdicionMiSesion() {
    const botonEditar = document.getElementById("boton-editar-datos");
    const botonCancelar = document.getElementById("boton-cancelar-edicion");
    const botonGuardar = document.getElementById("boton-guardar-edicion");

    if (botonEditar) {
        botonEditar.addEventListener("click", () => {
            rellenarDatosMiSesion();
            alternarModoEdicion(true);
            const campoNombre = document.getElementById("editable-nombre-completo");
            if (campoNombre) campoNombre.focus();
        });
    }

    if (botonCancelar) {
        botonCancelar.addEventListener("click", () => {
            rellenarDatosMiSesion();
            alternarModoEdicion(false);
        });
    }

    if (botonGuardar) {
        botonGuardar.addEventListener("click", guardarCambiosMiSesion);
    }
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", async () => {
    usuariosCargados = await cargarDatosUsuarios();
    rellenarDatosMiSesion();
    inicializarEdicionMiSesion();
});
