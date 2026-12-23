//------------DOCUMENTACIÓN GUARDADA-----------
export function renderizarListaDocumentacion(idContenedor, documentos, obtenerTexto) {
    const contenedor = document.getElementById(idContenedor);
    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (!Array.isArray(documentos) || documentos.length === 0) {
        contenedor.innerHTML = `<p class="sin-resultados">No hay documentación para los filtros seleccionados.</p>`;
        return;
    }

    for (const documento of documentos) {
        if (!documento) continue;
        const fila = document.createElement("div");
        fila.className = "item-documentacion";

        const archivo = documento.archivo || "#";
        const enlace = document.createElement("a");
        enlace.href = archivo;
        enlace.className = "item-documentacion-enlace";
        enlace.target = "_blank";
        enlace.rel = "noopener";
        enlace.textContent = obtenerTexto(documento);

        const botonVer = document.createElement("button");
        botonVer.type = "button";
        botonVer.className = "boton-secundario";
        botonVer.textContent = "Ver archivo";
        botonVer.addEventListener("click", () => {
            if (documento.archivo) {
                window.open(documento.archivo, "_blank", "noopener");
            }
        });

        fila.appendChild(enlace);
        fila.appendChild(botonVer);
        contenedor.appendChild(fila);
    }
}
