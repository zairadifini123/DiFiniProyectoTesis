import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";

const seccionesObrasSociales = ["ver-obras-sociales", "agregar-obra-social"];

document.addEventListener("DOMContentLoaded", () => {
    alternarSecciones("ver-obras-sociales", seccionesObrasSociales);

    const botonAgregar = document.getElementById("btn-agregar-obra-social");
    const vinculoVolver = document.querySelector(
        '#agregar-obra-social [data-seccion="ver-obras-sociales"]'
    );

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-obra-social", seccionesObrasSociales);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-obras-sociales", seccionesObrasSociales);
        });
    }
});