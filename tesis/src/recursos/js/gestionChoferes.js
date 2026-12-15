import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";

const seccionesChoferes = ["ver-choferes", "agregar-chofer"];

document.addEventListener("DOMContentLoaded", () => {
    alternarSecciones("ver-choferes", seccionesChoferes);

    const botonAgregar = document.getElementById("btn-agregar-chofer");
    const vinculoVolver = document.querySelector(
        '#agregar-chofer [data-seccion="ver-choferes"]'
    );

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-chofer", seccionesChoferes);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-choferes", seccionesChoferes);
        });
    }
});