// Maneja el login (Sin base de datos por ahora)
document.addEventListener("DOMContentLoaded", () => {
    const formulario = document.getElementById("formulario-roles");
    const botonInicio = document.getElementById("boton-inicio-sesion");
    const seleccionarRol = document.getElementById("rol-prueba");

    function guardarRolYEntrar(evento) {
        if (evento) {
            evento.preventDefault();
        }

        const rolElegido = seleccionarRol ? seleccionarRol.value : "operativo"; // Usa operativo por default
        sessionStorage.setItem("rolUsuario", rolElegido);
        window.location.href = "./index.html";
    }

    if (formulario) {
        formulario.addEventListener("submit", guardarRolYEntrar);
    }

    if (botonInicio) {
        botonInicio.addEventListener("click", guardarRolYEntrar);
    }
})