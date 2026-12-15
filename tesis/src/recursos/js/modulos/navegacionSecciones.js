export function alternarSecciones(idSeccionActiva, idsSecciones) {
    idsSecciones.forEach((id) => {
        const seccion = document.getElementById(id);
        if (seccion) {
            seccion.hidden = id !== idSeccionActiva;
        }
    });
}

export function actualizarEstadoBotones(selectorBotones, idSeccionActiva) {
    const botones = document.querySelectorAll(selectorBotones);
    botones.forEach((boton) => {
        const esActivo = boton.dataset.seccion === idSeccionActiva;
        boton.classList.toggle("boton-primario", esActivo);
        boton.classList.toggle("boton-contorno", !esActivo);
    });
}