//------------INICIALIZACIÓN DE VISTA COMÚN----------
import { aplicarFiltroRoles } from "./filtrosRoles.js";

const CLAVE_SESION = "sesionActual";
const PAGINA_LOGIN = "./login.html";

export function obtenerSesionActual() {
    const textoSesion = sessionStorage.getItem(CLAVE_SESION);
    if (!textoSesion) return null;
    try {
        return JSON.parse(textoSesion);
    } catch (error) {
        return null;
    }
}

export function cerrarSesion() {
    sessionStorage.removeItem(CLAVE_SESION);
    sessionStorage.removeItem("rolUsuario");
    window.location.href = PAGINA_LOGIN;
}

document.addEventListener("DOMContentLoaded", () => {
    const sesion = obtenerSesionActual();

    if (!sesion) {
        window.location.href = PAGINA_LOGIN;
        return;
    }

    document.body.dataset.vista = sesion.rol;
    aplicarFiltroRoles(sesion.rol);

    const botonCerrarSesion = document.getElementById("boton-cerrar-sesion");
    if (botonCerrarSesion) {
        botonCerrarSesion.addEventListener("click", (evento) => {
            evento.preventDefault();
            cerrarSesion();
        });
    }
});
