export function leerGuardado(clave) {
    const texto = localStorage.getItem(clave);
    if (!texto) return null;
    return JSON.parse(texto);
}

export function guardarEnStorage(clave, datos) {
    localStorage.setItem(clave, JSON.stringify(datos));
}

export async function cargarInicialJson(clave, urlJson, propiedadRaiz) {
    const existente = leerGuardado(clave);
    if (existente) return existente;

    const respuesta = await fetch(urlJson);
    if (!respuesta.ok) return [];

    const datos = await respuesta.json();
    const lista = Array.isArray(datos) ? datos : (datos[propiedadRaiz] || []);

    guardarEnStorage(clave, lista);
    return lista;
}

export async function sincronizarJsonConStorage(clave, urlJson, propiedadRaiz) {
    const actuales = leerGuardado(clave) || [];

    const respuesta = await fetch(urlJson);
    if (!respuesta.ok) return actuales;

    const datos = await respuesta.json();
    const desdeJson = Array.isArray(datos) ? datos : (datos[propiedadRaiz] || []);

    const mapaJson = new Map();
    for (let i = 0; i < desdeJson.length; i++) {
        mapaJson.set(desdeJson[i].id, desdeJson[i]);
    }

    const combinados = [];
    let huboCambios = actuales.length !== desdeJson.length;

    for (let j = 0; j < actuales.length; j++) {
        const actual = actuales[j];
        if (mapaJson.has(actual.id)) {
            combinados.push(mapaJson.get(actual.id));
            if (JSON.stringify(actual) !== JSON.stringify(mapaJson.get(actual.id))) {
                huboCambios = true;
            }
        } else {
            combinados.push(actual);
        }
    }

    for (let k = 0; k < desdeJson.length; k++) {
        const itemJson = desdeJson[k];
        let yaEstaba = false;
        for (let m = 0; m < combinados.length; m++) {
            if (combinados[m].id === itemJson.id) {
                yaEstaba = true;
                break;
            }
        }
        if (!yaEstaba) {
            combinados.push(itemJson);
            huboCambios = true;
        }
    }

    if (huboCambios || actuales.length === 0) {
        guardarEnStorage(clave, combinados);
    }

    return combinados;
}
