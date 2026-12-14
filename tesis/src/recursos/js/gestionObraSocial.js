//Maneja los botones para que muestre solo la seccion que se tiene que mostrar
function cambiarSeccionObraSocial(idSeccionActiva) {
    const seccionVerObraSocial = document.getElementById("ver-obras-sociales");
    const seccionAgregarObraSocial = document.getElementById("agregar-obra-social");

    if (!seccionVerObraSocial || !seccionAgregarObraSocial) {
        return;
    }

    const mostrarAgregarObraSocial = idSeccionActiva === "agregar-obra-social";

    seccionVerObraSocial.hidden = mostrarAgregarObraSocial;
    seccionAgregarObraSocial.hidden = !mostrarAgregarObraSocial;
}


document.addEventListener("DOMContentLoaded", () => {
    const botonAgregarObraSocial = document.getElementById("btn-agregar-obra-social");
    const vinculoVolverVerObraSocial = document.querySelector('#agregar-obra-social .vinculo-pre-cabecera[data-seccion="ver-obras-sociales"]');

    if (botonAgregarObraSocial) {
        botonAgregarObraSocial.addEventListener("click", () => {
            const destino = botonAgregarObraSocial.dataset.seccion || "agregar-obra-social";
            cambiarSeccionObraSocial(destino);
        });
    }

    if (vinculoVolverVerObraSocial) {
        vinculoVolverVerObraSocial.addEventListener("click", (evento) => {
            evento.preventDefault();
            const destino = vinculoVolverVerObraSocial.dataset.seccion || "ver-obras-sociales";
            cambiarSeccionObraSocial(destino);
        });
    }
});