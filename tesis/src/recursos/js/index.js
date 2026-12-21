//------IMPORTACIONES--------
import { obtenerSesionActual } from "./modulos/inicializarVistaComun.js";
import { cargarInicialJson, guardarEnStorage } from "./modulos/almacenamientoLocal.js";
import { capitalizarTexto } from "./modulos/texto.js";
import { URL_USUARIOS } from "./config.js";

//------------VARIABLES-----------------------
const CLAVE_USUARIOS = "usuarios";
const CLAVE_SESION = "sesionActual";
let usuariosCargados = [];

//Obtiene los datos cargados en el json de usuarios
async function cargarDatosUsuarios() {
    const usuarios = await cargarInicialJson(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    return Array.isArray(usuarios) ? usuarios : [];
}

//Busca y devuelve los datos completos del usuario que tiene la sesión iniciada
function obtenerUsuarioActivo() {
    const sesion = obtenerSesionActual();
    if (!sesion) return null;

    return usuariosCargados.find((u) => Number(u.id) === Number(sesion.id)) || sesion;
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

    if (datoNombre) datoNombre.textContent = usuario.nombreCompleto || "";
    if (datoRol) datoRol.textContent = capitalizarTexto(usuario.rol);
    if (datoUsuario) datoUsuario.textContent = usuario.nombreUsuario || "";
    if (datoContrasena) {
        const largo = (usuario.contrasena || "").length || 8;
        datoContrasena.textContent = "•".repeat(largo);
    }

    if (editableNombre) editableNombre.value = usuario.nombreCompleto || "";
    if (editableUsuario) editableUsuario.value = usuario.nombreUsuario || "";
    if (editableContrasena) editableContrasena.value = usuario.contrasena || "";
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

    const nuevoNombre = (document.getElementById("editable-nombre-completo")?.value || "").trim();
    const nuevoUsuario = (document.getElementById("editable-nombre-usuario")?.value || "").trim().toLowerCase();
    const nuevaContrasena = (document.getElementById("editable-contrasena")?.value || "").trim();

    if (!nuevoNombre || !nuevoUsuario || !nuevaContrasena) return;

    const indice = usuariosCargados.findIndex((u) => Number(u.id) === Number(sesion.id));
    if (indice !== -1) {
        usuariosCargados[indice].nombreCompleto = nuevoNombre;
        usuariosCargados[indice].nombreUsuario = nuevoUsuario;
        usuariosCargados[indice].contrasena = nuevaContrasena;

        guardarEnStorage(CLAVE_USUARIOS, usuariosCargados);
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
            document.getElementById("editable-nombre-completo")?.focus();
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
