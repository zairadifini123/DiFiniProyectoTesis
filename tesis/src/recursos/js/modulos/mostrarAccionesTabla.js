//------------MENÚS DE ACCIONES DE TABLA-----------
// Controla que cuando se apriete el botón de tres puntos se muestren los botones de adentro

function cerrarTodosLosMenus() {
    const menus = document.querySelectorAll(".menu-opciones");
    for (const menu of menus) {
        menu.hidden = true;
    }
}

export function inicializarMenusAcciones(contenedor, alElegir) {
    if (!contenedor) return;

    contenedor.addEventListener("click", (evento) => {
        const boton = evento.target.closest(".boton-circular");
        if (boton) {
            const contenedorAcciones = boton.closest(".acciones-tabla") || boton.parentElement;
            const menu = contenedorAcciones ? contenedorAcciones.querySelector(".menu-opciones") : null;
            const estabaAbierto = Boolean(menu && !menu.hidden);
            cerrarTodosLosMenus();
            if (menu) menu.hidden = estabaAbierto;
            return;
        }

        const opcion = evento.target.closest(".opcion-menu");
        if (opcion) {
            const fila = opcion.closest("tr");
            cerrarTodosLosMenus();
            if (alElegir) {
                alElegir(opcion.dataset.accion, fila ? fila.dataset.id || "" : "", fila);
            }
        }
    });

    document.addEventListener("click", (evento) => {
        if (!evento.target.closest(".acciones-tabla")) {
            cerrarTodosLosMenus();
        }
    });
}
