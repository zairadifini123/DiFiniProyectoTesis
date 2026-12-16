import { alternarSecciones } from "./modulos/navegacionSecciones.js";
import "./modulos/inicializarVistaComun.js";

const seccionesClientes = ["ver-clientes", "agregar-clientes"];

document.addEventListener("DOMContentLoaded", () => {
    alternarSecciones("ver-clientes", seccionesClientes);

    const botonAgregar = document.getElementById("btn-agregar-cliente");
    const vinculoVolver = document.querySelector(
        '#agregar-clientes [data-seccion="ver-clientes"]'
    );

    if (botonAgregar) {
        botonAgregar.addEventListener("click", () => {
            alternarSecciones(botonAgregar.dataset.seccion || "agregar-clientes", seccionesClientes);
        });
    }

    if (vinculoVolver) {
        vinculoVolver.addEventListener("click", (evento) => {
            evento.preventDefault();
            alternarSecciones(vinculoVolver.dataset.seccion || "ver-clientes", seccionesClientes);
        });
    }
});