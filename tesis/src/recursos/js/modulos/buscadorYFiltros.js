function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// 1. Buscador por texto
export function buscarPorTexto(registros, textoBusqueda, obtenerCampos) {
    const texto = normalizarTexto(textoBusqueda);
    if (!texto) return registros;

    const resultado = [];
    for (let i = 0; i < registros.length; i++) {
        const campos = obtenerCampos(registros[i]) || [];
        for (let j = 0; j < campos.length; j++) {
            if (normalizarTexto(campos[j]).includes(texto)) {
                resultado.push(registros[i]);
                break;
            }
        }
    }
    return resultado;
}

// 2. Filtro por combo (<select>)
export function filtrarPorCombo(registros, valorSeleccionado, obtenerValor) {
    const valor = normalizarTexto(valorSeleccionado);
    if (!valor || valor === "todos" || valor === "todas") return registros;

    const resultado = [];
    for (let i = 0; i < registros.length; i++) {
        if (normalizarTexto(obtenerValor(registros[i])) === valor) {
            resultado.push(registros[i]);
        }
    }
    return resultado;
}

// 3. Filtro por radio (<input type="radio">)
export function filtrarPorRadio(registros, nombreRadio, evaluarRegistro) {
    const marcado = document.querySelector(`input[name="${nombreRadio}"]:checked`);
    const valor = marcado ? normalizarTexto(marcado.value) : "todos";
    if (!valor || valor === "todos" || valor === "todas") return registros;

    const resultado = [];
    for (let i = 0; i < registros.length; i++) {
        if (evaluarRegistro(registros[i], valor)) {
            resultado.push(registros[i]);
        }
    }
    return resultado;
}
