//====================IMPORTACIONES==============================
import "./modulos/inicializarVistaComun.js";
import { aplicarFiltroRoles } from "./modulos/filtrosRoles.js";
import { obtenerSesionActual } from "./modulos/inicializarVistaComun.js";

//======================VARIABLES=====================================
const ROLES_PERMITIDOS = ["administrador"];

//=============================VALIDACION====================================
function tieneAccesoPanelGestion() {
    const sesion = obtenerSesionActual();
    if (!sesion || !sesion.rol) return false;
    const rolActual = String(sesion.rol).trim().toLowerCase();
    return ROLES_PERMITIDOS.includes(rolActual);
}

//------------INICIALIZACIÓN------------------
document.addEventListener("DOMContentLoaded", () => {
    aplicarFiltroRoles();

    if (!tieneAccesoPanelGestion()) {
        window.location.href = "./index.html";
    }
});
