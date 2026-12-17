async function cargarDocumentacionPredeterminada() {
    const respuesta = await fetch("./datos/datosDocumentacionPropia.json");
    return await respuesta.json();
}

function buscarDocumentacionPredeterminada(listaPredeterminada, idBuscado) {
    return listaPredeterminada.find((doc) => doc.id === idBuscado) || null;
}
