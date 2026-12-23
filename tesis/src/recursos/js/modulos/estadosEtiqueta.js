//------------ETIQUETAS DE ESTADO-------------
import { normalizarTexto } from "./texto.js";

const PALABRAS_CADUCADO = ["inactiv", "no pag", "demor", "rechaz", "caduc", "vencid", "bloque", "baja"];
const PALABRAS_PENDIENTE = ["pend", "vence", "por vencer", "revision", "revis", "taller", "manten", "sin vencimiento"];

export function obtenerClaseEstadoEtiqueta(estadoTexto) {
    const texto = normalizarTexto(estadoTexto);

    if (PALABRAS_CADUCADO.some((palabra) => texto.includes(palabra))) {
        return "etiqueta-estado-caducado";
    }

    if (PALABRAS_PENDIENTE.some((palabra) => texto.includes(palabra))) {
        return "etiqueta-estado-pendiente";
    }

    return "etiqueta-estado-activo";
}
