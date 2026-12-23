//------------RELLENAR COMBOS------------------
import { normalizarTexto } from "./texto.js";

export function rellenarCombos(
    selector,
    registros,
    obtenerDato,
    textoInicial = "Todos",
    valorInicial = "todos"
) {
    const desplegables = document.querySelectorAll(selector);
    if (desplegables.length === 0 || !Array.isArray(registros)) return;

    for (const desplegable of desplegables) {
        const valorPrevio = desplegable.value;
        desplegable.innerHTML = "";

        if (textoInicial !== null) {
            const opcionInicial = document.createElement("option");
            opcionInicial.value = valorInicial;
            opcionInicial.textContent = textoInicial;
            desplegable.appendChild(opcionInicial);
        }

        const clavesAgregadas = [];

        for (const registro of registros) {
            const dato = String(obtenerDato(registro) ?? "").trim();
            const clave = normalizarTexto(dato);

            if (!dato || clavesAgregadas.includes(clave)) continue;
            clavesAgregadas.push(clave);

            const opcion = document.createElement("option");
            opcion.value = dato;
            opcion.textContent = dato;
            desplegable.appendChild(opcion);
        }

        if (valorPrevio) {
            desplegable.value = valorPrevio;
            if (!desplegable.value) desplegable.value = valorInicial;
        }
    }
}
