async function carregarEncomendas() {
  try {
    const encomendasDB = await fetch("encomendadb.json");
    const listaPedidos = await encomendasDB.json();
    
    var relatorio = {};
    
    for (const pedido of listaPedidos) {
        for (const roupa of pedido.itens) {
            const idRoupa = `${pedido.escola} - ${roupa.peca} (Tam: ${roupa.genero} ${roupa.tamanho})`;
            if (relatorio[idRoupa]) {
                relatorio[idRoupa] = relatorio[idRoupa] + 1
            } else {
                relatorio[idRoupa] = 1
            }
        }
    }
    const lista = document.createElement("ul");
    lista.classList.add("relatorio-corte");
    // muda a partir daqui
    var nomesDasPecas = Object.keys(relatorio);
    nomesDasPecas.sort();
    
    for (const nomePeca of nomesDasPecas) {
        const quantidade = relatorio[nomePeca];
        const item = document.createElement("li");
        item.innerText = `${nomePeca} x${quantidade}`;
        lista.appendChild(item);
    }
    window.document.body.appendChild(lista);
    // fim
  } catch (erro) {
    console.log("Erro ao carregar:", erro);
  }
}
carregarEncomendas();
