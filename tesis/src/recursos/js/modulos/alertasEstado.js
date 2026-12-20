//------------ALERTAS DE ESTADO---------------
import { obtenerClaseEstadoEtiqueta } from "./estadosEtiqueta.js";

function mapearClaseAlerta(tipo) {
    if (tipo === "caducado" || tipo === "error" || tipo === "bloqueo") {
        return "etiqueta-estado-caducado";
    }
    if (tipo === "pendiente" || tipo === "advertencia" || tipo === "por-vencer") {
        return "etiqueta-estado-pendiente";
    }
    return obtenerClaseEstadoEtiqueta(tipo);
}

export function renderizarAlertasEstado(contenedorId, alertas) {
    let contenedor = null;
    if (contenedorId) {
        contenedor = document.getElementById(contenedorId);
    }
    if (!contenedor) {
        return;
    }

    contenedor.innerHTML = "";

    if (!Array.isArray(alertas) || alertas.length === 0) {
        return;
    }

    for (const alerta of alertas) {
        if (!alerta || !alerta.mensaje) {
            continue;
        }
        const span = document.createElement("span");
        const clase = mapearClaseAlerta(alerta.tipo);
        span.className = `etiqueta-estado ${clase}`;
        span.textContent = alerta.mensaje;
        contenedor.appendChild(span);
    }
}
