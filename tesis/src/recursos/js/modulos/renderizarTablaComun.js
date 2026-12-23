//------------TABLA COMÚN---------------------
import { obtenerClaseEstadoEtiqueta } from "./estadosEtiqueta.js";

export function renderizarFilaVaciaTabla(cuerpoTabla, cantidadColumnas, mensaje) {
    cuerpoTabla.innerHTML = `
        <tr class="filas-datos">
            <td class="celda-datos" colspan="${cantidadColumnas}" style="text-align: center;">
                ${mensaje}
            </td>
        </tr>
    `;
}

export function renderizarEtiquetaEstado(textoEstado) {
    const claseEstado = obtenerClaseEstadoEtiqueta(textoEstado);
    return `<span class="etiqueta-estado-tabla ${claseEstado}">${textoEstado}</span>`;
}

export function crearCeldaAccionesComun(id, nombreAtributo) {
    const celda = document.createElement("td");
    celda.className = "celda-datos";
    celda.dataset[nombreAtributo] = id != null ? String(id) : "";

    celda.innerHTML = `
        <div class="acciones-tabla">
            <button type="button" class="boton-circular" aria-label="Más opciones">
                <span class="mas-opciones" aria-hidden="true">⋮</span>
            </button>
            <div class="menu-opciones" role="menu" hidden>
                <button type="button" class="opcion-menu" role="menuitem" data-accion="editar">Editar</button>
                <button type="button" class="opcion-menu" role="menuitem" data-accion="ver-mas">Ver más</button>
                <button type="button" class="opcion-menu" role="menuitem" data-accion="eliminar">Eliminar</button>
            </div>
        </div>
    `;
    return celda;
}
