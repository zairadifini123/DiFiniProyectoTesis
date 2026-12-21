//------------TEXTO Y OPCIONES----------------
export function normalizarTexto(texto) {
    let valor = "";
    if (texto !== null && texto !== undefined) {
        valor = String(texto);
    }
    return valor
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

//Le pone la primer letra en mayuscula a las palabras
export function capitalizarTexto(texto) {
    if (!texto) return "";
    return texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();
}

export function esOpcionTodos(valor) {
    const limpio = normalizarTexto(valor);
    if (limpio === "todos" || limpio === "todas" || limpio === "") {
        return true;
    }
    return false;
}

