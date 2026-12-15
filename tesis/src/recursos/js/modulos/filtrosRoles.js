export function aplicarFiltroRoles(rolActivo = document.body.dataset.vista) {
    if (!rolActivo) {
        return;
    }

    const rolNormalizado = rolActivo.trim().toLowerCase();
    const elementosConRol = document.querySelectorAll("[data-role]");

    elementosConRol.forEach((elemento) => {
        const rolesPermitidos = (elemento.dataset.role || "")
            .split(",")
            .map((rol) => rol.trim().toLowerCase())
            .filter((rol) => rol !== "");

        const tieneAcceso = rolesPermitidos.includes(rolNormalizado);
        elemento.classList.toggle("oculto-por-rol", !tieneAcceso);
    });
}