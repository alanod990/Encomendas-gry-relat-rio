// Função auxiliar para ordenar tamanhos (Do Maior para o Menor)
function compararTamanhosDecrescente(a, b) {
  const mapaLetras = { pp: 1, p: 2, m: 3, g: 4, gg: 5, xg: 6, exg: 7 };
  const valorA = mapaLetras[a.toLowerCase()] || parseFloat(a);
  const valorB = mapaLetras[b.toLowerCase()] || parseFloat(b);

  if (valorA && valorB) return valorB - valorA;
  return b.localeCompare(a, undefined, { numeric: true });
}

async function gerarRelatorioHierarquico() {
  try {
    const response = await fetch("http://localhost:3000/api/vendas");
    const listaPedidos = await response.json();

    // 1. Filtro Global: Ignora pedidos Cancelados ou Entregues
    const pedidosAtivos = listaPedidos.filter(
      (p) => p.status_pedido !== "Cancelado" && p.status_pedido !== "Entregue",
    );

    const relatorio = {};

    for (const pedido of pedidosAtivos) {
      const escola = pedido.escola;
      if (!relatorio[escola]) relatorio[escola] = {};

      for (const roupa of pedido.itens) {
        // --- A CORREÇÃO ESTÁ AQUI ---
        // Se a peça específica já estiver marcada como "Pronta", ignoramos ela na contagem de corte.
        if (roupa.status_producao === "Pronta") {
          continue; // Pula para a próxima peça
        }
        // -----------------------------

        const nomePeca = roupa.peca;
        if (!relatorio[escola][nomePeca]) relatorio[escola][nomePeca] = {};

        const chaveVariacao = `${roupa.genero}|${roupa.tamanho}`;

        if (relatorio[escola][nomePeca][chaveVariacao]) {
          relatorio[escola][nomePeca][chaveVariacao] += roupa.quantidade;
        } else {
          relatorio[escola][nomePeca][chaveVariacao] = roupa.quantidade;
        }
      }
    }

    // --- RENDERIZAÇÃO ---
    const mainDiv = document.createElement("div");
    mainDiv.classList.add("main-div");

    const escolasOrdenadas = Object.keys(relatorio).sort();

    for (const escola of escolasOrdenadas) {
      const escolaDiv = document.createElement("div");
      escolaDiv.classList.add("escola-div");

      const tituloEscola = document.createElement("h2");
      tituloEscola.innerText = escola;
      escolaDiv.appendChild(tituloEscola);

      const pecasDaEscola = relatorio[escola];
      const pecasOrdenadas = Object.keys(pecasDaEscola).sort();

      // Se a escola não tiver peças pendentes (tudo pronto), não exibe o bloco vazio
      if (pecasOrdenadas.length === 0) {
        const aviso = document.createElement("p");
        aviso.innerText = "Tudo cortado/pronto nesta categoria.";
        aviso.style.fontStyle = "italic";
        aviso.style.color = "#888";
        escolaDiv.appendChild(aviso);
      }

      for (const nomePeca of pecasOrdenadas) {
        const pecaDiv = document.createElement("div");
        pecaDiv.classList.add("peca-div");

        const variacoesObj = pecasDaEscola[nomePeca];
        let totalPeca = 0;

        let listaVariacoes = Object.keys(variacoesObj).map((chave) => {
          const [genero, tamanho] = chave.split("|");
          const qtd = variacoesObj[chave];
          totalPeca += qtd;
          return { genero, tamanho, qtd };
        });

        listaVariacoes.sort((a, b) => {
          if (a.genero !== b.genero) return a.genero.localeCompare(b.genero);
          return compararTamanhosDecrescente(a.tamanho, b.tamanho);
        });

        const tituloPeca = document.createElement("h3");
        tituloPeca.innerHTML = `${nomePeca} <span class="total-badge">Faltam: ${totalPeca}</span>`;
        pecaDiv.appendChild(tituloPeca);

        const tabela = document.createElement("table");
        tabela.classList.add("tabela-variacoes");
        tabela.innerHTML = `<thead><tr><th>Gen</th><th>Tam</th><th>Qtd</th></tr></thead><tbody></tbody>`;
        const tbody = tabela.querySelector("tbody");

        const contagemGeneros = {};
        listaVariacoes.forEach((item) => {
          contagemGeneros[item.genero] =
            (contagemGeneros[item.genero] || 0) + 1;
        });

        const generosDesenhados = {};

        for (const item of listaVariacoes) {
          const tr = document.createElement("tr");
          if (!generosDesenhados[item.genero]) {
            const tdGenero = document.createElement("td");
            tdGenero.innerText = item.genero.toUpperCase();
            tdGenero.rowSpan = contagemGeneros[item.genero];
            tdGenero.classList.add("coluna-genero");
            tr.appendChild(tdGenero);
            generosDesenhados[item.genero] = true;
          }
          const tdTam = document.createElement("td");
          tdTam.innerText = item.tamanho;
          tr.appendChild(tdTam);

          const tdQtd = document.createElement("td");
          tdQtd.innerText = item.qtd;
          tdQtd.classList.add("coluna-qtd");
          tr.appendChild(tdQtd);

          tbody.appendChild(tr);
        }
        pecaDiv.appendChild(tabela);
        escolaDiv.appendChild(pecaDiv);
      }
      mainDiv.appendChild(escolaDiv);
    }

    const container = document.getElementById("relatorio-container");
    container.innerHTML = "";

    // Verifica se o relatório está vazio
    if (Object.keys(relatorio).length === 0) {
      container.innerHTML = "<h3>🎉 Nenhuma peça pendente para corte!</h3>";
    } else {
      container.appendChild(mainDiv);
    }
  } catch (erro) {
    console.error("Erro:", erro);
    alert("Erro ao carregar relatório.");
  }
}

gerarRelatorioHierarquico();
