//------------ALERTAS DE ESTADO---------------
import { obtenerClaseEstadoEtiqueta } from "./estadosEtiqueta.js";

function obtenerClaseAlerta(tipo) {
    if (tipo === "caducado" || tipo === "error" || tipo === "bloqueo") {
        return "etiqueta-estado-caducado";
    }
    if (tipo === "pendiente" || tipo === "advertencia" || tipo === "por-vencer") {
        return "etiqueta-estado-pendiente";
    }
    return obtenerClaseEstadoEtiqueta(tipo);
}

export function renderizarAlertasEstado(idContenedor, alertas) {
    const contenedor = idContenedor ? document.getElementById(idContenedor) : null;
    if (!contenedor) return;

    contenedor.innerHTML = "";
    if (!Array.isArray(alertas)) return;

    for (const alerta of alertas) {
        if (!alerta?.mensaje) continue;

        const etiqueta = document.createElement("span");
        const claseEstado = obtenerClaseAlerta(alerta.tipo);
        etiqueta.className = `etiqueta-estado ${claseEstado}`;
        etiqueta.textContent = alerta.mensaje;
        contenedor.appendChild(etiqueta);
    }
}
