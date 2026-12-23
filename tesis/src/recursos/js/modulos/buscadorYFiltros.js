//------------BUSCADOR Y FILTROS---------------
import { normalizarTexto, esOpcionTodos } from "./texto.js";

// 1. Buscador por texto
export function buscarPorTexto(registros, textoBusqueda, obtenerCampos) {
    const textoBuscado = normalizarTexto(textoBusqueda);
    if (!textoBuscado) return registros;

    return registros.filter((registro) => {
        const campos = obtenerCampos(registro) || [];
        return campos.some((campo) => normalizarTexto(campo).includes(textoBuscado));
    });
}

// 2. Filtro por combo (<select>)
export function filtrarPorCombo(registros, valorSeleccionado, obtenerValor) {
    if (esOpcionTodos(valorSeleccionado)) return registros;

    const valorBuscado = normalizarTexto(valorSeleccionado);
    return registros.filter((registro) => normalizarTexto(obtenerValor(registro)) === valorBuscado);
}

// 3. Filtro por radio (<input type="radio">)
export function filtrarPorRadio(registros, nombreRadio, evaluarRegistro) {
    const opcionMarcada = document.querySelector(`input[name="${nombreRadio}"]:checked`);
    const valorElegido = opcionMarcada ? opcionMarcada.value : "todos";

    if (esOpcionTodos(valorElegido)) return registros;

    const valorNormalizado = normalizarTexto(valorElegido);
    return registros.filter((registro) => evaluarRegistro(registro, valorNormalizado));
}
