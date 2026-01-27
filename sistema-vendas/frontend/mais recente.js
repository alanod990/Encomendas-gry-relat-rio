// Configuração
let DADOS_GLOBAIS = [];

document.addEventListener("DOMContentLoaded", () => {
  // Insere data de hoje
  document.getElementById("data-impressao").innerText =
    new Date().toLocaleDateString("pt-BR");

  // Configura o input de dias para atualizar em tempo real
  document.getElementById("filtro-dias").addEventListener("change", (e) => {
    renderizarPrioridades(e.target.value);
  });

  gerarRelatorioHierarquico();
});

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
    DADOS_GLOBAIS = await response.json();

    // Filtra pedidos ativos
    const pedidosAtivos = DADOS_GLOBAIS.filter(
      (p) => p.status_pedido !== "Cancelado" && p.status_pedido !== "Entregue",
    );

    // 1. Renderiza o topo (Prioridades)
    renderizarPrioridades(7); // Default 7 dias

    // 2. Processa o Relatório Principal
    const relatorioPadrao = {};
    const relatorioCustom = {};

    for (const pedido of pedidosAtivos) {
      const escola = pedido.escola;
      if (!relatorioPadrao[escola]) relatorioPadrao[escola] = {};
      if (!relatorioCustom[escola]) relatorioCustom[escola] = {};

      for (const roupa of pedido.itens) {
        if (roupa.status_producao === "Pronta") continue;

        const nomePeca = roupa.peca;
        const temObs =
          roupa.observacoes &&
          roupa.observacoes.trim() !== "" &&
          roupa.observacoes !== "---";

        if (temObs) {
          if (!relatorioCustom[escola][nomePeca])
            relatorioCustom[escola][nomePeca] = [];
          relatorioCustom[escola][nomePeca].push({
            genero: roupa.genero,
            tamanho: roupa.tamanho,
            qtd: roupa.quantidade,
            obs: roupa.observacoes,
            id_pedido: pedido.id_pedido, // MUDANÇA: Usando ID em vez de nome
          });
        } else {
          if (!relatorioPadrao[escola][nomePeca])
            relatorioPadrao[escola][nomePeca] = {};
          const chaveVariacao = `${roupa.genero}|${roupa.tamanho}`;

          if (relatorioPadrao[escola][nomePeca][chaveVariacao]) {
            relatorioPadrao[escola][nomePeca][chaveVariacao] +=
              roupa.quantidade;
          } else {
            relatorioPadrao[escola][nomePeca][chaveVariacao] = roupa.quantidade;
          }
        }
      }
    }

    // --- RENDERIZAÇÃO ---
    const mainDiv = document.createElement("div");
    mainDiv.classList.add("main-div");

    const todasEscolas = new Set([
      ...Object.keys(relatorioPadrao),
      ...Object.keys(relatorioCustom),
    ]);
    const escolasOrdenadas = Array.from(todasEscolas).sort();

    for (const escola of escolasOrdenadas) {
      const escolaDiv = document.createElement("div");
      escolaDiv.classList.add("escola-div");

      const pecasPadrao = relatorioPadrao[escola] || {};
      const pecasCustom = relatorioCustom[escola] || {};

      // --- CÁLCULO DOS TOTAIS POR ESCOLA ---
      let totalPadrao = 0;
      let totalCustom = 0;

      // Soma Padrão
      Object.values(pecasPadrao).forEach((variacoes) => {
        Object.values(variacoes).forEach((qtd) => (totalPadrao += qtd));
      });

      // Soma Custom (baseado na qtd de cada item no array)
      Object.values(pecasCustom).forEach((lista) => {
        lista.forEach((item) => (totalCustom += item.qtd));
      });

      const totalGeral = totalPadrao + totalCustom;

      const tituloEscola = document.createElement("h2");
      // MUDANÇA: Título com totais (Ex: Frei - Faltam 20 (17/3))
      tituloEscola.innerHTML = `${escola} <span style="font-weight:normal; font-size:0.7em; color:#555;">- Faltam ${totalGeral} (${totalPadrao}/${totalCustom})</span>`;
      escolaDiv.appendChild(tituloEscola);

      const todasPecas = new Set([
        ...Object.keys(pecasPadrao),
        ...Object.keys(pecasCustom),
      ]);
      const pecasOrdenadas = Array.from(todasPecas).sort();

      if (pecasOrdenadas.length === 0) {
        escolaDiv.innerHTML +=
          '<p style="color:#999; font-style:italic;">Nada pendente.</p>';
      }

      for (const nomePeca of pecasOrdenadas) {
        const pecaDiv = document.createElement("div");
        pecaDiv.classList.add("peca-div");

        const tituloPeca = document.createElement("h3");
        tituloPeca.innerText = nomePeca;
        pecaDiv.appendChild(tituloPeca);

        // TABELA PADRÃO
        if (
          pecasPadrao[nomePeca] &&
          Object.keys(pecasPadrao[nomePeca]).length > 0
        ) {
          const variacoesObj = pecasPadrao[nomePeca];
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

          tituloPeca.innerHTML += ` <span class="total-badge">Total: ${totalPeca}</span>`;

          const tabela = document.createElement("table");
          tabela.classList.add("tabela-variacoes");
          tabela.innerHTML = `<thead><tr><th>Gen</th><th>Tam</th><th>Qtd</th></tr></thead><tbody></tbody>`;
          const tbody = tabela.querySelector("tbody");

          const contagemGeneros = {};
          listaVariacoes.forEach(
            (item) =>
              (contagemGeneros[item.genero] =
                (contagemGeneros[item.genero] || 0) + 1),
          );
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
        }

        // TABELA CUSTOMIZADA
        if (pecasCustom[nomePeca] && pecasCustom[nomePeca].length > 0) {
          const listaCustom = pecasCustom[nomePeca];

          const avisoDiv = document.createElement("div");
          avisoDiv.classList.add("custom-alert");
          avisoDiv.innerHTML = "⚠️ Peças com Medidas/Obs Especiais";
          pecaDiv.appendChild(avisoDiv);

          const tabelaCustom = document.createElement("table");
          tabelaCustom.classList.add("tabela-variacoes", "tabela-custom");
          tabelaCustom.innerHTML = `
                        <thead>
                            <tr style="background-color: #f8d7da;">
                                <th>Ped</th> <th>Gen</th>
                                <th>Tam</th>
                                <th>Qtd</th>
                                <th>Observação</th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    `;
          const tbodyCustom = tabelaCustom.querySelector("tbody");

          listaCustom.forEach((item) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                            <td><span class="obs-id">${item.id_pedido}</span></td>
                            <td>${item.genero.toUpperCase()}</td>
                            <td>${item.tamanho}</td>
                            <td style="font-weight:bold">${item.qtd}</td>
                            <td style="text-align:left; padding-left:8px; color: #721c24;">
                                <strong>${item.obs}</strong>
                            </td>
                        `;
            tbodyCustom.appendChild(tr);
          });
          pecaDiv.appendChild(tabelaCustom);
        }
        escolaDiv.appendChild(pecaDiv);
      }
      mainDiv.appendChild(escolaDiv);
    }

    const container = document.getElementById("relatorio-container");
    container.innerHTML = "";
    if (todasEscolas.size === 0)
      container.innerHTML = "<h3>🎉 Nenhuma peça pendente!</h3>";
    else container.appendChild(mainDiv);
  } catch (erro) {
    console.error("Erro:", erro);
    alert("Erro ao carregar relatório.");
  }
}

// --- FUNÇÃO NOVA: CALCULAR E EXIBIR PRIORIDADES ---
function renderizarPrioridades(diasLimite) {
  const container = document.getElementById("lista-prioridade");
  container.innerHTML = "";
  const hoje = new Date();

  // Conjunto para guardar nomes únicos de peças atrasadas
  const pecasAtrasadas = new Set();
  let contagemPedidosAtrasados = 0;

  const pedidosAtivos = DADOS_GLOBAIS.filter(
    (p) => p.status_pedido !== "Cancelado" && p.status_pedido !== "Entregue",
  );

  pedidosAtivos.forEach((pedido) => {
    // Verifica atraso
    const dataCriacao = new Date(pedido.data_criacao);
    const diasPassados = Math.floor(
      (hoje - dataCriacao) / (1000 * 60 * 60 * 24),
    );

    if (diasPassados >= diasLimite) {
      // Verifica se o pedido ainda tem itens não prontos
      const temPendencia = pedido.itens.some(
        (i) => i.status_producao !== "Pronta",
      );

      if (temPendencia) {
        contagemPedidosAtrasados++;
        // Adiciona os nomes das peças pendentes na lista
        pedido.itens.forEach((item) => {
          if (item.status_producao !== "Pronta") {
            pecasAtrasadas.add(item.peca);
          }
        });
      }
    }
  });

  if (pecasAtrasadas.size === 0) {
    container.innerHTML =
      '<span style="color:green">Nenhum atraso crítico!</span>';
    return;
  }

  // Cria as tags visuais
  pecasAtrasadas.forEach((nomePeca) => {
    const tag = document.createElement("span");
    tag.classList.add("priority-tag");
    tag.innerText = nomePeca;
    container.appendChild(tag);
  });

  const resumo = document.createElement("div");
  resumo.style.width = "100%";
  resumo.style.marginTop = "10px";
  resumo.style.fontWeight = "bold";
  resumo.innerText = `Total: ${contagemPedidosAtrasados} pedidos com mais de ${diasLimite} dias. Focar nestas peças acima.`;
  container.appendChild(resumo);
}
