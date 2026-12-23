//------ACCIONES DE TABLA-----------------------
import { leerGuardado, guardarEnAlmacenamiento } from "./almacenamientoLocal.js";
import { inicializarMenusAcciones } from "./mostrarAccionesTabla.js";

function obtenerListaSegura(claveAlmacenamiento) {
    const datos = leerGuardado(claveAlmacenamiento);
    if (Array.isArray(datos)) return datos;
    if (datos && Array.isArray(datos.clientes)) return datos.clientes;
    return [];
}

// Busca un registro por id dentro de una lista
function buscarRegistroPorId(lista, idRegistro) {
    return lista.find((registro) => registro && String(registro.id) === String(idRegistro)) || null;
}

// Elimina un registro por id y guarda la lista nueva
function borrarRegistroPorId(claveAlmacenamiento, idRegistro) {
    const lista = obtenerListaSegura(claveAlmacenamiento);
    const nuevaLista = lista.filter((registro) => registro && String(registro.id) !== String(idRegistro));

    guardarEnAlmacenamiento(claveAlmacenamiento, nuevaLista);
    return nuevaLista;
}

// Conecta el menú ⋮ de una tabla con una configuración simple
export function inicializarAccionesTabla(configuracion) {
    const selectorTabla = configuracion.selectorTabla || ".cuerpo-tabla";
    const cuerpoTabla = document.querySelector(selectorTabla);
    if (!cuerpoTabla) return;

    function manejarAccion(accion, idRegistro, fila) {
        if (!idRegistro) return;

        const clave = configuracion.claveAlmacenamiento;
        const lista = obtenerListaSegura(clave);
        const registro = buscarRegistroPorId(lista, idRegistro);

        if (accion === "ver-mas") {
            if (configuracion.alVer) {
                configuracion.alVer(registro, idRegistro, fila);
            } else {
                console.log("Ver más:", registro, idRegistro);
            }
            return;
        }

        if (accion === "editar") {
            if (configuracion.alEditar) {
                configuracion.alEditar(registro, idRegistro, fila);
            } else {
                console.log("Editar:", registro, idRegistro);
            }
            return;
        }

        if (accion === "eliminar") {
            if (configuracion.alEliminar) {
                configuracion.alEliminar(registro, idRegistro, fila);
                return;
            }

            const listaActualizada = borrarRegistroPorId(clave, idRegistro);
            if (configuracion.dibujarTabla) {
                configuracion.dibujarTabla(listaActualizada);
            }
        }
    }

    inicializarMenusAcciones(cuerpoTabla, manejarAccion);
}
