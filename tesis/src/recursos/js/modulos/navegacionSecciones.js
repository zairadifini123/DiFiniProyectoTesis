//------------NAVEGACIÓN DE SECCIONES-----------
export function alternarSecciones(idSeccionActiva, idsSecciones) {
    for (const idSeccion of idsSecciones) {
        const seccion = document.getElementById(idSeccion);
        if (seccion) {
            seccion.hidden = idSeccion !== idSeccionActiva;
        }
    }
}

export function actualizarEstadoBotones(selectorBotones, idSeccionActiva) {
    const botones = document.querySelectorAll(selectorBotones);

    for (const boton of botones) {
        const esActivo = boton.dataset.seccion === idSeccionActiva;
        boton.classList.toggle("boton-primario", esActivo);
        boton.classList.toggle("boton-contorno", !esActivo);
    }
}
