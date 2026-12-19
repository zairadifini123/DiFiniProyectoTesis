//------ACCIONES DE TABLA-----------------------

import { leerGuardado, guardarEnStorage } from "./almacenamientoLocal.js";
import { inicializarMenusAcciones } from "./mostrarAccionesTabla.js";

//Busca un registro por id dentro de una lista
function buscarRegistroPorId(lista, idRegistro) {
    for (let i = 0; i < lista.length; i++) {
        if (String(lista[i].id) === String(idRegistro)) {
            return lista[i];
        }
    }
    return null;
}

//Elimina un registro por id y guarda la lista nueva
function borrarRegistroPorId(claveAlmacenamiento, idRegistro) {
    const lista = leerGuardado(claveAlmacenamiento) || [];
    const nuevaLista = [];

    for (let i = 0; i < lista.length; i++) {
        if (String(lista[i].id) !== String(idRegistro)) {
            nuevaLista.push(lista[i]);
        }
    }

    guardarEnStorage(claveAlmacenamiento, nuevaLista);
    return nuevaLista;
}

//Conecta el menú ⋮ de una tabla con una configuración simple
export function inicializarAccionesTabla(configuracion) {
    const selectorTabla = configuracion.selectorTabla || ".cuerpo-tabla";
    const cuerpoTabla = document.querySelector(selectorTabla);
    if (!cuerpoTabla) return;

    function manejarAccion(accion, idRegistro, fila) {
        if (!idRegistro) return;

        const clave = configuracion.claveAlmacenamiento;
        const lista = leerGuardado(clave) || [];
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
