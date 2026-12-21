import { URL_USUARIOS } from "./config.js";
import { cargarInicialJson } from "./modulos/almacenamientoLocal.js";

const CLAVE_USUARIOS = "usuarios";
const CLAVE_SESION = "sesionActual";
const PAGINA_PRINCIPAL = "index.html";

const formularioSesion = document.getElementById("formulario-sesion");
const campoUsuario = document.getElementById("nombre-usuario");
const campoContrasena = document.getElementById("contrasena-sesion");

const errorUsuario = document.getElementById("error-usuario");
const errorContrasena = document.getElementById("error-contrasena");
const errorGeneral = document.getElementById("error-general");

function mostrarError(elemento, mensaje) {
    if (elemento) {
        elemento.textContent = mensaje;
    }
}

function limpiarErrores() {
    mostrarError(errorUsuario, "");
    mostrarError(errorContrasena, "");
    mostrarError(errorGeneral, "");
}

function configurarLimpiezaAlEscribir(campo, mensajeError) {
    if (!campo || !mensajeError) return;

    campo.addEventListener("input", () => {
        mostrarError(mensajeError, "");
        mostrarError(errorGeneral, "");
    });
}

function iniciarEventosLimpieza() {
    configurarLimpiezaAlEscribir(campoUsuario, errorUsuario);
    configurarLimpiezaAlEscribir(campoContrasena, errorContrasena);
}

async function obtenerUsuarios() {
    const usuarios = await cargarInicialJson(CLAVE_USUARIOS, URL_USUARIOS, "usuarios");
    return Array.isArray(usuarios) ? usuarios : [];
}

function leerDatosFormulario(formulario) {
    const datosFormulario = new FormData(formulario);
    return {
        nombreUsuario: String(datosFormulario.get("nombre-usuario") ?? "").trim().toLowerCase(),
        contrasena: String(datosFormulario.get("contrasena-sesion") ?? "").trim(),
    };
}

function validarCamposVacios({ nombreUsuario, contrasena }) {
    let esValido = true;

    if (!nombreUsuario) {
        mostrarError(errorUsuario, "Ingresá tu nombre de usuario.");
        esValido = false;
    }

    if (!contrasena) {
        mostrarError(errorContrasena, "Ingresá tu contraseña.");
        esValido = false;
    }

    return esValido;
}

function construirSesion(usuario) {
    return {
        id: usuario.id,
        nombreCompleto: usuario.nombreCompleto,
        nombreUsuario: usuario.nombreUsuario,
        rol: usuario.rol.trim().toLowerCase(),
        estado: usuario.estado,
        choferId: usuario.choferId ?? null,
    };
}

function autenticarUsuario(datosForm, listaUsuarios) {
    const encontrado = listaUsuarios.find(
        (usuario) => usuario.nombreUsuario.trim().toLowerCase() === datosForm.nombreUsuario
    );

    if (!encontrado) {
        return { ok: false, campo: "usuario", mensaje: "El nombre de usuario no existe." };
    }

    if (String(encontrado.contrasena ?? "").trim() !== datosForm.contrasena) {
        return { ok: false, campo: "contrasena", mensaje: "Contraseña incorrecta." };
    }

    if (encontrado.estado !== "Activo") {
        return { ok: false, campo: "general", mensaje: "Tu usuario se encuentra Inactivo." };
    }

    return { ok: true, sesion: construirSesion(encontrado) };
}

async function manejarInicioSesion(evento) {
    evento.preventDefault();
    limpiarErrores();

    const datosForm = leerDatosFormulario(formularioSesion);
    if (!validarCamposVacios(datosForm)) return;

    try {
        const listaUsuarios = await obtenerUsuarios();
        const resultado = autenticarUsuario(datosForm, listaUsuarios);

        if (!resultado.ok) {
            if (resultado.campo === "usuario") {
                mostrarError(errorUsuario, resultado.mensaje);
            } else if (resultado.campo === "contrasena") {
                mostrarError(errorContrasena, resultado.mensaje);
            } else {
                mostrarError(errorGeneral, resultado.mensaje);
            }
            return;
        }

        sessionStorage.setItem(CLAVE_SESION, JSON.stringify(resultado.sesion));
        sessionStorage.setItem("rolUsuario", resultado.sesion.rol);
        window.location.href = PAGINA_PRINCIPAL;
    } catch (error) {
        mostrarError(errorGeneral, "Error al verificar los datos de sesión.");
        console.error(error);
    }
}

function iniciarLogin() {
    if (!formularioSesion) return;

    sessionStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem("rolUsuario");

    iniciarEventosLimpieza();
    formularioSesion.addEventListener("submit", manejarInicioSesion);
}

iniciarLogin();
