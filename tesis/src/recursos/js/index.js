import { alternarSecciones, actualizarEstadoBotones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";
import { aplicarFiltroRoles } from "./modulos/filtrosRoles.js";

const seccionesIndex = ["mi-cuenta", "usuarios-y-permisos"];
const botonesIndex = ".subpestanas [data-seccion]";

function mostrarSeccionIndex(idSeccionActiva) {
    alternarSecciones(idSeccionActiva, seccionesIndex);
    actualizarEstadoBotones(botonesIndex, idSeccionActiva);
    aplicarFiltroRoles();
}

document.addEventListener("DOMContentLoaded", () => {
    mostrarSeccionIndex("mi-cuenta");

    const botonesSeccion = document.querySelectorAll(botonesIndex);
    botonesSeccion.forEach((boton) => {
        boton.addEventListener("click", () => {
            if (boton.dataset.seccion) {
                mostrarSeccionIndex(boton.dataset.seccion);
            }
        });
    });
});