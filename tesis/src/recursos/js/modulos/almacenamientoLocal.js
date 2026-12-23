export function leerGuardado(clave) {
    const texto = localStorage.getItem(clave);
    if (!texto) return null;
    try {
        return JSON.parse(texto);
    } catch (error) {
        return null;
    }
}

export function guardarEnAlmacenamiento(clave, datos) {
    localStorage.setItem(clave, JSON.stringify(datos));
}

export async function cargarInicialJson(clave, rutaJson, propiedadRaiz) {
    const guardado = leerGuardado(clave);
    if (guardado) return guardado;

    const respuesta = await fetch(rutaJson);
    if (!respuesta.ok) return [];

    const datos = await respuesta.json();
    const lista = Array.isArray(datos) ? datos : (datos && datos[propiedadRaiz]) || [];

    guardarEnAlmacenamiento(clave, lista);
    return lista;
}

export async function sincronizarJsonConAlmacenamiento(clave, rutaJson, propiedadRaiz) {
    const guardadoCrudo = leerGuardado(clave);
    const listaGuardada = Array.isArray(guardadoCrudo)
        ? guardadoCrudo
        : (guardadoCrudo && Array.isArray(guardadoCrudo[propiedadRaiz]) ? guardadoCrudo[propiedadRaiz] : []);

    const respuesta = await fetch(rutaJson);
    if (!respuesta.ok) return listaGuardada;

    const datos = await respuesta.json();
    const listaJson = Array.isArray(datos) ? datos : (datos && Array.isArray(datos[propiedadRaiz]) ? datos[propiedadRaiz] : []);

    const listaCombinada = listaGuardada.map((registroGuardado) => {
        const registroJson = listaJson.find(
            (elemento) => elemento && registroGuardado && String(elemento.id) === String(registroGuardado.id)
        );
        return registroJson || registroGuardado;
    });

    for (const registroJson of listaJson) {
        if (!registroJson) continue;
        const yaExiste = listaCombinada.some(
            (elemento) => elemento && String(elemento.id) === String(registroJson.id)
        );
        if (!yaExiste) {
            listaCombinada.push(registroJson);
        }
    }

    if (JSON.stringify(listaGuardada) !== JSON.stringify(listaCombinada)) {
        guardarEnAlmacenamiento(clave, listaCombinada);
    }

    return listaCombinada;
}
