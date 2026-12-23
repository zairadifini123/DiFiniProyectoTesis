//====================IMPORTACIONES==============================
import { guardarEnAlmacenamiento, leerGuardado } from "./almacenamientoLocal.js";
import { rellenarCombos } from "./rellenarCombos.js";
import { normalizarTexto } from "./texto.js";

//======================VARIABLES=====================================
let idUsuarioEnEdicion = null;
let choferesReferencia = [];

//=============================ELEMENTOS====================================
// Centraliza los elementos del formulario para no repetir getElementById en cada función
export function obtenerElementosFormularioUsuarios() {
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

//==================================COMBO CHOFERES========================================
// Busca un chofer por su nombre completo dentro de choferesReferencia y devuelve su id numérico
function obtenerChoferIdPorNombre(nombreCompleto) {
    const nombreBuscado = normalizarTexto(nombreCompleto);
    for (let i = 0; i < choferesReferencia.length; i++) {
        const ch = choferesReferencia[i];
        if (!ch) continue;
        const personales = ch.datosPersonales || {};
        const nombre = ((ch.nombre || personales.nombre || "") + " " + (ch.apellido || personales.apellido || "")).trim();
        if (normalizarTexto(nombre) === nombreBuscado) {
            if (ch.id !== undefined && ch.id !== null) {
                return ch.id;
            }
            return null;
        }
    }
    return null;
}

// Muestra u oculta el combo de chofer dependiendo del rol elegido en #rol-sistema
export function alternarCampoChoferPorRol() {
    const elementos = obtenerElementosFormularioUsuarios();
    const selectRol = elementos.selectRol;
    const selectChofer = elementos.selectChofer;
    const contenedorChofer = selectChofer ? selectChofer.closest(".campo-individual") : null;

    if (!selectRol || !selectChofer || !contenedorChofer) return;

    const esChofer = normalizarTexto(selectRol.value) === "chofer";
    contenedorChofer.hidden = !esChofer;
    selectChofer.required = esChofer;

    if (!esChofer) {
        selectChofer.value = "";
    }
}

function inicializarEventosCombosUsuarios() {
    const elementos = obtenerElementosFormularioUsuarios();
    const selectRol = elementos.selectRol;
    const selectChofer = elementos.selectChofer;
    const campoNombre = elementos.campoNombre;
    const campoUsuario = elementos.campoUsuario;

    if (selectRol) {
        selectRol.addEventListener("change", alternarCampoChoferPorRol);
        alternarCampoChoferPorRol();
    }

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

//==================================ESTADO FORMULARIO========================================
// Deja el formulario limpio y vuelve al modo de creación de cuenta nueva
export function limpiarFormularioUsuarios() {
    const elementos = obtenerElementosFormularioUsuarios();
    const formulario = elementos.formulario;
    const campoContrasena = elementos.campoContrasena;
    const botonGuardar = elementos.botonGuardar;

    idUsuarioEnEdicion = null;
    if (formulario) formulario.reset();
    if (campoContrasena) {
        campoContrasena.required = true;
        campoContrasena.placeholder = "";
    }
    if (botonGuardar) botonGuardar.textContent = "Guardar cuenta";
    alternarCampoChoferPorRol();
}

// Carga una cuenta existente en el formulario para editarla sin exponer la contraseña
export function cargarUsuarioEnFormulario(usuario) {
    if (!usuario) return;

    const elementos = obtenerElementosFormularioUsuarios();
    const selectRol = elementos.selectRol;
    const selectChofer = elementos.selectChofer;
    const campoNombre = elementos.campoNombre;
    const campoUsuario = elementos.campoUsuario;
    const campoContrasena = elementos.campoContrasena;
    const selectEstado = elementos.selectEstado;
    const botonGuardar = elementos.botonGuardar;

    idUsuarioEnEdicion = usuario.id;

    if (selectRol) {
        if (normalizarTexto(usuario.rol) === "chofer") {
            selectRol.value = "chofer";
        } else {
            selectRol.value = usuario.rol;
        }
        alternarCampoChoferPorRol();
    }

    if (selectChofer && normalizarTexto(usuario.rol) === "chofer") {
        selectChofer.value = usuario.nombreCompleto || "";
    }

    if (campoNombre) campoNombre.value = usuario.nombreCompleto || "";
    if (campoUsuario) campoUsuario.value = usuario.nombreUsuario || "";
    if (campoContrasena) {
        campoContrasena.value = "";
        campoContrasena.required = false;
        campoContrasena.placeholder = "Dejar vacío para mantener la actual";
    }
    if (selectEstado) selectEstado.value = usuario.estado || "Activo";
    if (botonGuardar) botonGuardar.textContent = "Actualizar cuenta";

    const formularioRoles = document.getElementById("formulario-roles");
    if (formularioRoles) {
        formularioRoles.scrollIntoView({ behavior: "smooth" });
    }
    if (campoNombre) campoNombre.focus();
}

// Limpia el formulario solo si el usuario eliminado era el que estaba en edición
export function limpiarSiEraUsuarioEnEdicion(idRegistro) {
    if (idUsuarioEnEdicion !== null && String(idUsuarioEnEdicion) === String(idRegistro)) {
        limpiarFormularioUsuarios();
    }
}

//==================================LECTURA Y GUARDADO========================================
function obtenerDatosFormularioCuenta() {
    const elementos = obtenerElementosFormularioUsuarios();
    const selectRol = elementos.selectRol;
    const selectChofer = elementos.selectChofer;
    const campoNombre = elementos.campoNombre;
    const campoUsuario = elementos.campoUsuario;
    const campoContrasena = elementos.campoContrasena;
    const selectEstado = elementos.selectEstado;

    const valorRol = selectRol ? selectRol.value : "";
    const esChofer = normalizarTexto(valorRol) === "chofer";
    let rolTexto = valorRol;
    if (esChofer) {
        rolTexto = "Chofer";
    }

    let choferId = null;
    if (esChofer && selectChofer) {
        choferId = obtenerChoferIdPorNombre(selectChofer.value);
    }

    return {
        nombreCompleto: (campoNombre ? campoNombre.value : "").trim(),
        nombreUsuario: (campoUsuario ? campoUsuario.value : "").trim().toLowerCase(),
        contrasena: campoContrasena ? campoContrasena.value : "",
        rol: rolTexto,
        estado: selectEstado ? selectEstado.value : "Activo",
        choferId: choferId,
    };
}

function obtenerListaActualUsuarios(claveStorage) {
    const guardados = leerGuardado(claveStorage);
    if (Array.isArray(guardados)) return guardados;
    if (guardados && Array.isArray(guardados.usuarios)) return guardados.usuarios;
    return [];
}

function inicializarBotonCancelarCuenta() {
    const elementos = obtenerElementosFormularioUsuarios();
    if (!elementos.botonCancelar || !elementos.formulario) return;

    elementos.botonCancelar.addEventListener("click", limpiarFormularioUsuarios);
}

function inicializarBotonGuardarCuenta(claveStorage, alGuardar) {
    const elementos = obtenerElementosFormularioUsuarios();
    const formulario = elementos.formulario;
    if (!formulario) return;

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const datosCuenta = obtenerDatosFormularioCuenta();
        const listaActual = obtenerListaActualUsuarios(claveStorage);
        const nuevaLista = [];

        if (idUsuarioEnEdicion !== null) {
            for (let i = 0; i < listaActual.length; i++) {
                const u = listaActual[i];
                if (!u) continue;
                if (String(u.id) !== String(idUsuarioEnEdicion)) {
                    nuevaLista.push(u);
                    continue;
                }

                let contrasenaFinal = u.contrasena;
                if (datosCuenta.contrasena) {
                    contrasenaFinal = datosCuenta.contrasena;
                }

                nuevaLista.push(Object.assign({}, u, datosCuenta, {
                    contrasena: contrasenaFinal,
                }));
            }
        } else {
            let maxId = 0;
            for (let i = 0; i < listaActual.length; i++) {
                const u = listaActual[i];
                const numeroId = u ? Number(u.id) || 0 : 0;
                if (numeroId > maxId) {
                    maxId = numeroId;
                }
            }

            for (let i = 0; i < listaActual.length; i++) {
                nuevaLista.push(listaActual[i]);
            }

            nuevaLista.push(Object.assign({ id: maxId + 1 }, datosCuenta));
        }

        guardarEnAlmacenamiento(claveStorage, nuevaLista);
        limpiarFormularioUsuarios();

        if (typeof alGuardar === "function") {
            alGuardar(nuevaLista);
        }
    });
}

//==================================INICIALIZACIÓN========================================
export function inicializarFormularioUsuarios(opciones) {
    const config = opciones || {};
    const claveStorage = config.claveStorage || "usuarios";
    const alGuardar = config.alGuardar;
    choferesReferencia = Array.isArray(config.choferes) ? config.choferes : [];

    rellenarCombos(
        "#seleccionar-chofer, .js-combo-choferes",
        choferesReferencia,
        (ch) => {
            const personales = ch.datosPersonales || {};
            return ((ch.nombre || personales.nombre || "") + " " + (ch.apellido || personales.apellido || "")).trim();
        },
        "Seleccionar chofer",
        ""
    );

    inicializarEventosCombosUsuarios();
    inicializarBotonCancelarCuenta();
    inicializarBotonGuardarCuenta(claveStorage, alGuardar);
}
