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
    if (Array.isArray(usuarios)) {
        return usuarios;
    }
    return [];
}

function leerDatosFormulario(formulario) {
    const datosFormulario = new FormData(formulario);
    const usuarioCrudo = datosFormulario.get("nombre-usuario");
    const contrasenaCruda = datosFormulario.get("contrasena-sesion");

    let nombreUsuario = "";
    if (usuarioCrudo !== null && usuarioCrudo !== undefined) {
        nombreUsuario = String(usuarioCrudo).trim().toLowerCase();
    }

    let contrasena = "";
    if (contrasenaCruda !== null && contrasenaCruda !== undefined) {
        contrasena = String(contrasenaCruda).trim();
    }

    return {
        nombreUsuario: nombreUsuario,
        contrasena: contrasena,
    };
}

function validarCamposVacios(datosForm) {
    let esValido = true;

    if (!datosForm.nombreUsuario) {
        mostrarError(errorUsuario, "Ingresá tu nombre de usuario.");
        esValido = false;
    }

    if (!datosForm.contrasena) {
        mostrarError(errorContrasena, "Ingresá tu contraseña.");
        esValido = false;
    }

    return esValido;
}

function construirSesion(usuario) {
    let choferId = null;
    if (usuario.choferId !== undefined) {
        choferId = usuario.choferId;
    }

    return {
        id: usuario.id,
        nombreCompleto: usuario.nombreCompleto,
        nombreUsuario: usuario.nombreUsuario,
        rol: usuario.rol.trim().toLowerCase(),
        estado: usuario.estado,
        choferId: choferId,
    };
}

function autenticarUsuario(datosForm, listaUsuarios) {
    let encontrado = null;

    for (let i = 0; i < listaUsuarios.length; i++) {
        const usuario = listaUsuarios[i];
        if (!usuario || !usuario.nombreUsuario) continue;
        if (usuario.nombreUsuario.trim().toLowerCase() === datosForm.nombreUsuario) {
            encontrado = usuario;
            break;
        }
    }

    if (!encontrado) {
        return { ok: false, campo: "usuario", mensaje: "El nombre de usuario no existe." };
    }

    let contrasenaGuardada = "";
    if (encontrado.contrasena !== undefined && encontrado.contrasena !== null) {
        contrasenaGuardada = String(encontrado.contrasena).trim();
    }

    if (contrasenaGuardada !== datosForm.contrasena) {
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
