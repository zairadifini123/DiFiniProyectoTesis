//------------FECHAS Y VENCIMIENTOS-----------
import { normalizarTexto } from "./texto.js";

const DIAS_AVISO_VENCIMIENTO = 30;

function obtenerFechaSinHora(fechaTexto) {
    if (!fechaTexto) return null;

    const fecha = new Date(`${fechaTexto}T00:00:00`);
    if (Number.isNaN(fecha.getTime())) return null;

    fecha.setHours(0, 0, 0, 0);
    return fecha;
}

export function diasHastaVencimiento(fechaVencimiento) {
    const fecha = obtenerFechaSinHora(fechaVencimiento);
    if (!fecha) return null;

    const actual = new Date();
    actual.setHours(0, 0, 0, 0);

    const msPorDia = 1000 * 60 * 60 * 24;
    const utcFecha = Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
    const utcActual = Date.UTC(actual.getFullYear(), actual.getMonth(), actual.getDate());

    return Math.round((utcFecha - utcActual) / msPorDia);
}

export function estaVencida(fechaVencimiento) {
    const diasRestantes = diasHastaVencimiento(fechaVencimiento);
    return diasRestantes !== null && diasRestantes < 0;
}

export function estadoDocumento(datosDocumento, textoRespaldo = "") {
    const fechaVencimiento = datosDocumento?.fechaVencimiento || null;
    const texto = normalizarTexto(textoRespaldo);
    const diasRestantes = diasHastaVencimiento(fechaVencimiento);

    if (diasRestantes !== null && diasRestantes < 0) {
        return "Vencido";
    }
    if (texto.includes("vence") || texto.includes("por vencer") || texto.includes("pendiente")) {
        return "Por vencer";
    }
    if (diasRestantes === null) {
        return "Sin vencimiento";
    }
    if (diasRestantes <= DIAS_AVISO_VENCIMIENTO) {
        return "Por vencer";
    }

    return "Vigente";
}
