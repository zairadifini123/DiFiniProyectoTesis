//------------FECHAS Y VENCIMIENTOS-----------
import { normalizarTexto } from "./texto.js";

const DIAS_AVISO_VENCIMIENTO = 30;

function obtenerFechaSoloDia(fechaTexto) {
    if (!fechaTexto) {
        return null;
    }
    const fecha = new Date(String(fechaTexto) + "T00:00:00");
    if (Number.isNaN(fecha.getTime())) {
        return null;
    }
    fecha.setHours(0, 0, 0, 0);
    return fecha;
}

export function estaVencida(fechaVencimiento) {
    const fecha = obtenerFechaSoloDia(fechaVencimiento);
    if (!fecha) {
        return false;
    }
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    if (fecha < hoy) {
        return true;
    }
    return false;
}

export function estadoDocumento(datosDoc, textoRespaldo = "") {
    let fechaVencimiento = null;
    if (datosDoc && datosDoc.fechaVencimiento) {
        fechaVencimiento = datosDoc.fechaVencimiento;
    }

    const texto = normalizarTexto(textoRespaldo);

    if (fechaVencimiento && estaVencida(fechaVencimiento)) {
        return "Vencido";
    }
    if (texto.includes("vence") || texto.includes("por vencer") || texto.includes("pendiente")) {
        return "Por vencer";
    }
    if (!fechaVencimiento) {
        return "Sin vencimiento";
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const limite = new Date(hoy);
    limite.setDate(limite.getDate() + DIAS_AVISO_VENCIMIENTO);

    const vencimiento = obtenerFechaSoloDia(fechaVencimiento);
    if (vencimiento && vencimiento >= hoy && vencimiento <= limite) {
        return "Por vencer";
    }

    return "Vigente";
}

export function diasHastaVencimiento(fechaVencimiento) {
    const fecha = obtenerFechaSoloDia(fechaVencimiento);
    if (!fecha) {
        return null;
    }
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const msPorDia = 1000 * 60 * 60 * 24;
    return Math.round((fecha - hoy) / msPorDia);
}
