// Maneja los botones para que muestre solo la sección que se tiene que mostrar
function cambiarSeccionIndex(idSeccionActiva) {
    const seccionMiCuenta = document.getElementById("mi-cuenta");
    const seccionUsuariosYPermisos = document.getElementById("usuarios-y-permisos");

    if (!seccionMiCuenta || !seccionUsuariosYPermisos) {
        return;
    }

    const mostrarUsuariosYPermisos = idSeccionActiva === "usuarios-y-permisos";

    seccionMiCuenta.hidden = mostrarUsuariosYPermisos;
    seccionUsuariosYPermisos.hidden = !mostrarUsuariosYPermisos;

    // Actualiza la clase visual de los botones de subpestañas
    const botonesSeccion = document.querySelectorAll(".subpestanas [data-seccion]");
    botonesSeccion.forEach((boton) => {
        const esActivo = boton.dataset.seccion === idSeccionActiva;
        boton.classList.toggle("boton-primario", esActivo);
        boton.classList.toggle("boton-contorno", !esActivo);
    });
}

document.addEventListener("DOMContentLoaded", () => {
    // Arranca mostrando Mi cuenta y ocultando Usuarios y permisos
    cambiarSeccionIndex("mi-cuenta");

    const botonesSeccion = document.querySelectorAll(".subpestanas [data-seccion]");
    botonesSeccion.forEach((boton) => {
        boton.addEventListener("click", () => {
            const destino = boton.dataset.seccion;
            if (destino) {
                cambiarSeccionIndex(destino);
            }
        });
    });
});