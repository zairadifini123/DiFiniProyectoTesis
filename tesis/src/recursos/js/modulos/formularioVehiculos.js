// Centraliza los elementos del formulario para no repetir getElementById
function obtenerElementosFormularioObraSocial() {
    const seccionFormulario = document.getElementById("agregar-obra-social");
    return {
        formulario: seccionFormulario?.querySelector("form"),
        tituloSeccion: seccionFormulario?.querySelector(".titulo-principal"),
        campoNombre: document.getElementById("nombre-obra-social"),
        selectEstadoPago: document.getElementById("estado-pago"),
        selectModalidad: document.getElementById("modalidad-obra-social"),
        selectEstadoActividad: document.getElementById("estado-actividad"),
        checkRequiereDoc: document.getElementById("requiere-documentacion"),
        botonGuardar: seccionFormulario?.querySelector('button[type="submit"]'),
        botonCancelar: document.getElementById("boton-cancelar"),
    };
}