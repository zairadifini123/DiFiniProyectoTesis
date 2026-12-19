function normalizarTexto(texto) {
    return String(texto ?? "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

export function rellenarCombos(
    selector,
    registros,
    obtenerDato,
    textoInicial = "Todos",
    valorInicial = "todos"
) {
    const selects = document.querySelectorAll(selector);
    if (!selects.length || !Array.isArray(registros)) return;

    for (let s = 0; s < selects.length; s++) {
        const select = selects[s];
        const valorPrevio = select.value;
        select.innerHTML = "";

        if (textoInicial !== null) {
            const opcionDefault = document.createElement("option");
            opcionDefault.value = valorInicial;
            opcionDefault.textContent = textoInicial;
            select.appendChild(opcionDefault);
        }

        const agregados = [];

        for (let i = 0; i < registros.length; i++) {
            const dato = String(obtenerDato(registros[i]) ?? "").trim();
            const clave = normalizarTexto(dato);

            if (!dato || agregados.includes(clave)) continue;
            agregados.push(clave);

            const opcion = document.createElement("option");
            opcion.value = dato;
            opcion.textContent = dato;
            select.appendChild(opcion);
        }

        if (valorPrevio) {
            select.value = valorPrevio;
            if (!select.value) select.value = valorInicial;
        }
    }
}
