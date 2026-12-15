import { aplicarFiltroRoles } from "./filtrosRoles.js";

// Manejo de roles de usuario
function obtenerRolActual() {
    const rolGuardado = sessionStorage.getItem("rolUsuario");
    if (rolGuardado) {
        document.body.dataset.vista = rolGuardado;
    }
    return document.body.dataset.vista;
}

document.addEventListener("DOMContentLoaded", () => {
    const rolActivo = obtenerRolActual();
    aplicarFiltroRoles(rolActivo);
});