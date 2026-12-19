//Controla que cuando se apriete el boton de tres puntos se muestren los botones de adentro

export function inicializarMenusAcciones(contenedor, alElegir) {
    if (!contenedor) return;

    contenedor.addEventListener("click", (e) => {
        const boton = e.target.closest(".boton-circular");
        if (boton) {
            const menu = boton.parentElement.querySelector(".menu-opciones");
            const estabaAbierto = menu && !menu.hidden;
            document.querySelectorAll(".menu-opciones").forEach((m) => (m.hidden = true));
            if (menu) menu.hidden = estabaAbierto;
            return;
        }

        const opcion = e.target.closest(".opcion-menu");
        if (opcion) {
            const fila = opcion.closest("tr");
            opcion.closest(".menu-opciones").hidden = true;
            alElegir?.(opcion.dataset.accion, fila?.dataset.id || "", fila);
        }
    });

    document.addEventListener("click", (e) => {
        if (!e.target.closest(".acciones-tabla")) {
            document.querySelectorAll(".menu-opciones").forEach((m) => (m.hidden = true));
        }
    });
}
