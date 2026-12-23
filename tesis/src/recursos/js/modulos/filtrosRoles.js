//------------FILTRO DE ROLES------------------
import { normalizarTexto } from "./texto.js";

export function aplicarFiltroRoles(rolActivo = document.body.dataset.vista) {
    if (!rolActivo) return;

    const rolActual = normalizarTexto(rolActivo);
    const elementosConRol = document.querySelectorAll("[data-role]");

    for (const elemento of elementosConRol) {
        const rolesPermitidos = (elemento.dataset.role || "").split(",").map(normalizarTexto);
        const tieneAcceso = rolesPermitidos.includes(rolActual);

        elemento.classList.toggle("oculto-por-rol", !tieneAcceso);
    }
}
