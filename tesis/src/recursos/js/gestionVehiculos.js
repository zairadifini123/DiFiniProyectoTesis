import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";

const seccionesVehiculos = ["ver-vehiculos", "agregar-vehiculo"];

document.addEventListener("DOMContentLoaded", () => {
    alternarSecciones("ver-vehiculos", seccionesVehiculos);

    const botonAgregar = document.getElementById("btn-agregar-vehiculo");
    const vinculoVolver = document.querySelector(
        '#agregar-vehiculo [data-seccion="ver-vehiculos"]'
    );

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-vehiculos", seccionesVehiculos);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-vehiculos", seccionesVehiculos);
        });
    }
});