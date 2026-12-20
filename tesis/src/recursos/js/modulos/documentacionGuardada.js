//------------DOCUMENTACIÓN GUARDADA-----------
export function renderizarListaDocumentacion(contenedorId, items, obtenerTexto) {
    const contenedor = document.getElementById(contenedorId);
    if (!contenedor) {
        return;
    }

    contenedor.innerHTML = "";

    if (!Array.isArray(items) || items.length === 0) {
        contenedor.innerHTML = `<p class="sin-resultados">No hay documentación para los filtros seleccionados.</p>`;
        return;
    }

    for (const item of items) {
        const fila = document.createElement("div");
        fila.className = "item-documentacion";

        const enlace = document.createElement("a");
        enlace.href = item.archivo;
        enlace.className = "item-documentacion-enlace";
        enlace.target = "_blank";
        enlace.rel = "noopener";
        enlace.textContent = obtenerTexto(item);

        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "boton-secundario";
        boton.textContent = "Ver archivo";
        boton.addEventListener("click", () => {
            window.open(item.archivo, "_blank", "noopener");
        });

        fila.appendChild(enlace);
        fila.appendChild(boton);
        contenedor.appendChild(fila);
    }
}
