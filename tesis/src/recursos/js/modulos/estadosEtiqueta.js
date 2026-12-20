//------------ETIQUETAS DE ESTADO-------------
import { normalizarTexto } from "./texto.js";

export function obtenerClaseEstadoEtiqueta(estadoTexto) {
    const texto = normalizarTexto(estadoTexto);

    if (
        texto.includes("inactiv") ||
        texto.includes("no pag") ||
        texto.includes("demor") ||
        texto.includes("rechaz") ||
        texto.includes("caduc") ||
        texto.includes("vencid") ||
        texto.includes("bloque") ||
        texto.includes("baja")
    ) {
        return "etiqueta-estado-caducado";
    }

    if (
        texto.includes("pend") ||
        texto.includes("vence") ||
        texto.includes("por vencer") ||
        texto.includes("revision") ||
        texto.includes("revis") ||
        texto.includes("taller") ||
        texto.includes("manten") ||
        texto.includes("sin vencimiento")
    ) {
        return "etiqueta-estado-pendiente";
    }

    return "etiqueta-estado-activo";
}
