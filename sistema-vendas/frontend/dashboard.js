let TODAS_VENDAS = [];
let VENDAS_FILTRADAS = [];
let PAGINA_ATUAL = 1;
const ITENS_POR_PAGINA = 20;

document.addEventListener("DOMContentLoaded", async () => {
  await carregarDados();
  let timeout;
  document.getElementById("searchInput").addEventListener("keyup", (e) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => aplicarFiltros(e.target.value), 300);
  });
});

async function carregarDados() {
  try {
    const res = await fetch("http://localhost:3000/api/vendas");
    TODAS_VENDAS = await res.json();

    // Ordenação padrão: Mais recentes primeiro
    TODAS_VENDAS.sort(
      (a, b) => new Date(b.data_criacao) - new Date(a.data_criacao),
    );

    VENDAS_FILTRADAS = TODAS_VENDAS;
    renderizarLista();
  } catch (erro) {
    console.error("Erro:", erro);
    alert("Erro ao conectar com o servidor.");
  }
}

// --- FUNÇÕES DE ATUALIZAÇÃO ---
async function atualizarStatusPedido(idMongo, novoStatus) {
  const venda = TODAS_VENDAS.find((v) => v._id === idMongo);
  if (!venda) return;
  venda.status_pedido = novoStatus;
  try {
    await fetch(`http://localhost:3000/api/vendas/${idMongo}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(venda),
    });
    renderizarLista(); // Re-renderiza para aplicar nova cor
  } catch (erro) {
    alert("Erro: " + erro);
  }
}

async function toggleItemStatus(idMongo, indexItem, checkbox) {
  const venda = TODAS_VENDAS.find((v) => v._id === idMongo);
  if (!venda) return;

  venda.itens[indexItem].status_producao = checkbox.checked
    ? "Pronta"
    : "Aguardando";

  // Auto-update status se tudo estiver pronto
  const todosProntos = venda.itens.every((i) => i.status_producao === "Pronta");
  if (todosProntos && venda.status_pedido === "Pendente") {
    if (
      confirm(
        "Todas as peças prontas! Marcar pedido como 'Pronto para Entrega'?",
      )
    ) {
      // Você pode criar um status específico ou deixar visualmente verde
      // Por enquanto, vamos manter Pendente mas o visual ficará verde pela lógica de cor
    }
  }

  try {
    await fetch(`http://localhost:3000/api/vendas/${idMongo}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(venda),
    });
    renderizarLista();
  } catch (erro) {
    checkbox.checked = !checkbox.checked;
    alert("Erro ao salvar.");
  }
}

// --- LÓGICA DE FILTRO E ORDENAÇÃO (POWER SEARCH) ---
function aplicarFiltros(texto) {
  let termos = texto.toLowerCase().split(" ");
  let criterioOrdenacao = null;

  // 1. Extrai comando de ordenação (ex: sort:atraso)
  termos = termos.filter((termo) => {
    if (termo.startsWith("sort:")) {
      criterioOrdenacao = termo.split(":")[1];
      return false; // Remove da lista de busca textual
    }
    return true;
  });

  // 2. Filtra os Itens
  VENDAS_FILTRADAS = TODAS_VENDAS.filter((venda) => {
    return termos.every((termo) => {
      if (!termo) return true;

      if (termo.includes(":")) {
        const [chave, valor] = termo.split(":");
        if (chave === "id")
          return venda.id_pedido.toLowerCase().includes(valor);
        if (chave === "escola")
          return venda.escola.toLowerCase().includes(valor);
        if (chave === "resp")
          return venda.responsaveis.some((r) =>
            r.toLowerCase().includes(valor),
          );
        if (chave === "tel")
          return venda.telefones.some((t) => t.includes(valor));
        if (chave === "comanda")
          return venda.comanda && venda.comanda.includes(valor);
        if (chave === "status")
          return venda.status_pedido.toLowerCase().includes(valor);
      }
      const textoGeral = JSON.stringify(venda).toLowerCase();
      return textoGeral.includes(termo);
    });
  });

  // 3. Aplica Ordenação (Se houver comando)
  if (criterioOrdenacao) {
    ordenarLista(criterioOrdenacao);
  } else {
    // Padrão: ID Decrescente (Mais novos primeiro se o ID for sequencial ou data)
    // Se quiser padrão por Data:
    // VENDAS_FILTRADAS.sort((a, b) => new Date(b.data_criacao) - new Date(a.data_criacao));
  }

  PAGINA_ATUAL = 1;
  renderizarLista();
}

function ordenarLista(criterio) {
  const hoje = new Date();

  VENDAS_FILTRADAS.sort((a, b) => {
    switch (criterio) {
      case "id": // sort:id
        return a.id_pedido.localeCompare(b.id_pedido, undefined, {
          numeric: true,
        });

      case "escola": // sort:escola
        return a.escola.localeCompare(b.escola);

      case "recentes": // sort:recentes (Data Decrescente)
        return new Date(b.data_criacao) - new Date(a.data_criacao);

      case "antigos": // sort:antigos (Data Crescente)
        return new Date(a.data_criacao) - new Date(b.data_criacao);

      case "atraso": // sort:atraso (Mais atrasados primeiro)
        // Pendentes aparecem primeiro, ordenados por data antiga
        if (a.status_pedido !== "Pendente" && b.status_pedido === "Pendente")
          return 1;
        if (a.status_pedido === "Pendente" && b.status_pedido !== "Pendente")
          return -1;
        return new Date(a.data_criacao) - new Date(b.data_criacao);

      case "status": // sort:status
        return a.status_pedido.localeCompare(b.status_pedido);

      default:
        return 0;
    }
  });
}

// --- RENDERIZAÇÃO ---
function renderizarLista() {
  const container = document.getElementById("ordersList");
  container.innerHTML = "";

  const inicio = (PAGINA_ATUAL - 1) * ITENS_POR_PAGINA;
  const itensPagina = VENDAS_FILTRADAS.slice(inicio, inicio + ITENS_POR_PAGINA);

  const totalPaginas =
    Math.ceil(VENDAS_FILTRADAS.length / ITENS_POR_PAGINA) || 1;
  document.getElementById("pageInfo").innerText =
    `Página ${PAGINA_ATUAL} de ${totalPaginas}`;
  document.getElementById("btnPrev").disabled = PAGINA_ATUAL === 1;
  document.getElementById("btnNext").disabled = PAGINA_ATUAL === totalPaginas;

  if (itensPagina.length === 0) {
    container.innerHTML =
      '<p style="text-align:center; padding:20px;">Nenhum pedido encontrado.</p>';
    return;
  }

  itensPagina.forEach((venda) => {
    const div = document.createElement("div");
    div.classList.add("order-card");

    const statusInfo = calcularStatusInteligente(venda);

    // Define estilo da barra
    let estiloHeader = "";
    let classeHeader = "";

    if (statusInfo.corHex) {
      // Se for atrasado, usamos cor dinâmica via style inline
      estiloHeader = `background-color: ${statusInfo.corHex} !important;`;
      classeHeader = "bg-atrasado"; // Para manter borda e fonte
    } else {
      // Se for status normal, usamos classes CSS
      classeHeader = statusInfo.classe;
    }

    const selectStatus = `
            <select onchange="atualizarStatusPedido('${venda._id}', this.value)" 
                    style="padding: 5px; border-radius: 5px; border: 1px solid #ccc; opacity: 0.9; cursor: pointer;">
                <option value="Pendente" ${venda.status_pedido === "Pendente" ? "selected" : ""}>Pendente</option>
                <option value="Entregue" ${venda.status_pedido === "Entregue" ? "selected" : ""}>Entregue</option>
                <option value="Cancelado" ${venda.status_pedido === "Cancelado" ? "selected" : ""}>Cancelado</option>
            </select>
        `;

    div.innerHTML = `
            <div class="order-header ${classeHeader}" style="${estiloHeader}" onclick="toggleDetails(this)">
                <div><strong>${venda.id_pedido}</strong></div>
                <div>${venda.escola}</div>
                <div>${venda.responsaveis[0] || "-"}</div>
                <div>${formatarData(venda.data_criacao)}</div>
                <div>${selectStatus}</div>
                <div style="font-weight:bold; font-size:0.9em;">${statusInfo.texto}</div>
                <div>▼</div>
            </div>
            
            <div class="order-details">
                <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                    <div>
                        <strong>Telefones:</strong> ${venda.telefones.join(", ")}<br>
                        <strong>Último Contato:</strong> ${venda.datas_contato.length > 0 ? formatarData(venda.datas_contato[venda.datas_contato.length - 1]) : "Nunca"}
                    </div>
                    <div style="display:flex; gap:10px;">
                         <button class="btn-action btn-delete" onclick="deletarVenda('${venda._id}')" style="background:#dc3545; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">🗑</button>
                         <a href="cadastro.html?id=${venda._id}" class="btn-action btn-edit" style="background:#ffc107; color:black; text-decoration:none; padding:5px 10px; border-radius:4px; font-size:13px; font-weight:bold;">✏️ Editar</a>
                    </div>
                </div>
                
                <table style="width:100%; border-collapse:collapse;">
                    <tr style="background:#eee;"><th>Pronto?</th><th>Peça</th><th>Gen</th><th>Tam</th><th>Qtd</th><th>Obs</th></tr>
                    ${venda.itens
                      .map(
                        (item, index) => `
                        <tr style="${item.status_producao === "Pronta" ? "background-color: #d1e7dd;" : ""}">
                            <td style="text-align:center; padding:5px; border-bottom:1px solid #ddd;">
                                <input type="checkbox" 
                                    style="width: 18px; height: 18px; cursor:pointer;"
                                    ${item.status_producao === "Pronta" ? "checked" : ""} 
                                    onchange="toggleItemStatus('${venda._id}', ${index}, this)">
                            </td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.peca}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.genero}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.tamanho}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.quantidade}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd; font-style:italic; color:#666;">${item.observacoes || ""}</td>
                        </tr>
                    `,
                      )
                      .join("")}
                </table>
            </div>
        `;
    container.appendChild(div);
  });
}

// --- LÓGICA DE CORES INTELIGENTE ---
function calcularStatusInteligente(venda) {
  const hoje = new Date();

  // 1. Status Definitivos (Azul e Cinza)
  if (venda.status_pedido === "Entregue") {
    return { texto: "Entregue", classe: "bg-entregue" };
  }
  if (venda.status_pedido === "Cancelado") {
    return { texto: "Cancelado", classe: "bg-cancelado" };
  }

  // 2. Verifica se tudo está pronto (Verde)
  const tudoPronto = venda.itens.every((i) => i.status_producao === "Pronta");
  if (tudoPronto) {
    return { texto: "Pronto p/ Entrega", classe: "bg-pronto" };
  }

  // 3. Pendente e Atrasado (Vermelho Dinâmico)
  const dataCriacao = new Date(venda.data_criacao);
  const diasPassados = Math.floor((hoje - dataCriacao) / (1000 * 60 * 60 * 24));

  if (diasPassados > 30) {
    // Cálculo de Intensidade do Vermelho (HSL)
    // 30 dias = L 90% (vermelho bem claro)
    // 90 dias = L 60% (vermelho escuro/intenso)

    let lightness = 90 - (diasPassados - 30) * 0.5;
    if (lightness < 60) lightness = 60; // Limite de escuridão

    return {
      texto: `${diasPassados} dias atrasado`,
      classe: "bg-atrasado", // Mantém a borda e fonte
      corHex: `hsl(0, 100%, ${lightness}%)`, // Fundo dinâmico
    };
  }

  // 4. Pendente Normal (Amarelo)
  return { texto: `Em produção (${diasPassados} dias)`, classe: "bg-pendente" };
}

// --- UTILITÁRIOS ---
function formatarData(dataISO) {
  if (!dataISO) return "-";
  const data = new Date(dataISO);
  return data.toLocaleDateString("pt-BR");
}

function mudarPagina(delta) {
  PAGINA_ATUAL += delta;
  renderizarLista();
  window.scrollTo(0, 0);
}

function toggleDetails(header) {
  const details = header.nextElementSibling;
  details.classList.toggle("open");
}

async function deletarVenda(id) {
  if (confirm("Tem certeza que deseja apagar este pedido?")) {
    try {
      const res = await fetch(`http://localhost:3000/api/vendas/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        alert("Apagado!");
        carregarDados();
      }
    } catch (e) {
      console.error(e);
    }
  }
}
