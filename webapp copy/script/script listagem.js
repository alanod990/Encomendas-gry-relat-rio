async function carregarEncomendas() {
  try {
    const encomendasDB = await fetch("encomendadb.json");
    const listaPedidos = await encomendasDB.json();

    const lista = document.createElement("ul");
    lista.classList.add("encomenda");

    //const item = document.createElement("li");
    //lista.appendChild(item)

    for (const pedido of listaPedidos) {
      for (const roupa of pedido.itens) {
        const itemLista = document.createElement("li");
        itemLista.innerText = `${roupa.peca} (Tam: ${roupa.genero} ${roupa.tamanho})`;
        lista.appendChild(itemLista);
      }
    }
    window.document.body.appendChild(lista);
  } catch (erro) {
    console.log("Erro ao carregar:", erro);
  }
}
carregarEncomendas();
