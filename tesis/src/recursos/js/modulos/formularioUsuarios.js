//====================IMPORTACIONES==============================
import { guardarEnStorage, leerGuardado } from "./almacenamientoLocal.js";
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
    const encontrado = choferesReferencia.find((ch) => {
        const nombre = `${ch.nombre || ch.datosPersonales?.nombre || ""} ${ch.apellido || ch.datosPersonales?.apellido || ""}`.trim();
        return normalizarTexto(nombre) === nombreBuscado;
    });
    return encontrado ? (encontrado.id ?? null) : null;
}

// Muestra u oculta el combo de chofer dependiendo del rol elegido en #rol-sistema
export function alternarCampoChoferPorRol() {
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

function inicializarEventosCombosUsuarios() {
    const { selectRol, selectChofer, campoNombre, campoUsuario } = obtenerElementosFormularioUsuarios();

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
    const { formulario, campoContrasena, botonGuardar } = obtenerElementosFormularioUsuarios();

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

    const {
        selectRol,
        selectChofer,
        campoNombre,
        campoUsuario,
        campoContrasena,
        selectEstado,
        botonGuardar,
    } = obtenerElementosFormularioUsuarios();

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
    if (campoContrasena) {
        campoContrasena.value = "";
        campoContrasena.required = false;
        campoContrasena.placeholder = "Dejar vacío para mantener la actual";
    }
    if (selectEstado) selectEstado.value = usuario.estado || "Activo";
    if (botonGuardar) botonGuardar.textContent = "Actualizar cuenta";

    document.getElementById("formulario-roles")?.scrollIntoView({ behavior: "smooth" });
    campoNombre?.focus();
}

// Limpia el formulario solo si el usuario eliminado era el que estaba en edición
export function limpiarSiEraUsuarioEnEdicion(idRegistro) {
    if (idUsuarioEnEdicion !== null && String(idUsuarioEnEdicion) === String(idRegistro)) {
        limpiarFormularioUsuarios();
    }
}

//==================================LECTURA Y GUARDADO========================================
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

function obtenerListaActualUsuarios(claveStorage) {
    const guardados = leerGuardado(claveStorage) || [];
    if (Array.isArray(guardados)) return guardados;
    if (Array.isArray(guardados.usuarios)) return guardados.usuarios;
    return [];
}

function inicializarBotonCancelarCuenta() {
    const { formulario, botonCancelar } = obtenerElementosFormularioUsuarios();
    if (!botonCancelar || !formulario) return;

    botonCancelar.addEventListener("click", limpiarFormularioUsuarios);
}

function inicializarBotonGuardarCuenta(claveStorage, alGuardar) {
    const { formulario } = obtenerElementosFormularioUsuarios();
    if (!formulario) return;

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const datosCuenta = obtenerDatosFormularioCuenta();
        const listaActual = obtenerListaActualUsuarios(claveStorage);
        let nuevaLista;

        if (idUsuarioEnEdicion !== null) {
            nuevaLista = listaActual.map((u) => {
                if (String(u.id) !== String(idUsuarioEnEdicion)) return u;
                return {
                    ...u,
                    ...datosCuenta,
                    contrasena: datosCuenta.contrasena ? datosCuenta.contrasena : u.contrasena,
                };
            });
        } else {
            const nuevoId = listaActual.length > 0
                ? Math.max(...listaActual.map((u) => Number(u.id) || 0)) + 1
                : 1;

            nuevaLista = [
                ...listaActual,
                {
                    id: nuevoId,
                    ...datosCuenta,
                },
            ];
        }

        guardarEnStorage(claveStorage, nuevaLista);
        limpiarFormularioUsuarios();

        if (typeof alGuardar === "function") {
            alGuardar(nuevaLista);
        }
    });
}

//==================================INICIALIZACIÓN========================================
export function inicializarFormularioUsuarios({ claveStorage, choferes = [], alGuardar }) {
    choferesReferencia = Array.isArray(choferes) ? choferes : [];

    rellenarCombos(
        "#seleccionar-chofer, .js-combo-choferes",
        choferesReferencia,
        (ch) => `${ch.nombre || ch.datosPersonales?.nombre || ""} ${ch.apellido || ch.datosPersonales?.apellido || ""}`.trim(),
        "Seleccionar chofer",
        ""
    );

    inicializarEventosCombosUsuarios();
    inicializarBotonCancelarCuenta();
    inicializarBotonGuardarCuenta(claveStorage, alGuardar);
}
