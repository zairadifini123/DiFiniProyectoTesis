// Centraliza los elementos del formulario para no repetir getElementById
function obtenerElementosFormularioChofer() {
    const seccionFormulario = document.getElementById("agregar-chofer");
    return {
        formulario: seccionFormulario?.querySelector("form"),
        tituloSeccion: seccionFormulario?.querySelector(".titulo-principal"),
        campoNombre: document.getElementById("nombre-chofer"),
        campoApellido: document.getElementById("apellido-chofer"),
        campoDni: document.getElementById("dni-chofer"),
        campoTelefono: document.getElementById("telefono-chofer"),
        campoDomicilio: document.getElementById("domicilio-chofer"),
        selectVehiculo: document.getElementById("vehiculo-chofer"),
        selectEstadoOperativo: document.getElementById("estado-operativo-chofer"),
        campoObservaciones: document.getElementById("observaciones-chofer"),
        botonGuardar: seccionFormulario?.querySelector('button[type="submit"]'),
        botonCancelar: document.getElementById("boton-cancelar-chofer"),
    };
}