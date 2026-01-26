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
    VENDAS_FILTRADAS = TODAS_VENDAS;
    renderizarLista();
  } catch (erro) {
    console.error("Erro:", erro);
    alert("Erro ao conectar com o servidor.");
  }
}

// --- FUNÇÕES DE ATUALIZAÇÃO RÁPIDA (NOVAS) ---

// 1. Alternar Status do PEDIDO Inteiro
async function atualizarStatusPedido(idMongo, novoStatus) {
  // Acha a venda na memória local primeiro
  const venda = TODAS_VENDAS.find((v) => v._id === idMongo);
  if (!venda) return;

  venda.status_pedido = novoStatus; // Atualiza visualmente logo (Otimista)

  try {
    await fetch(`http://localhost:3000/api/vendas/${idMongo}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(venda),
    });
    // Não precisa dar alert, só recarrega pra confirmar visual
    carregarDados();
  } catch (erro) {
    alert("Erro ao atualizar status: " + erro);
  }
}

// 2. Alternar Status de um ITEM (Checkbox)
async function toggleItemStatus(idMongo, indexItem, checkbox) {
  const venda = TODAS_VENDAS.find((v) => v._id === idMongo);
  if (!venda) return;

  // Muda o status no objeto local
  const novoStatus = checkbox.checked ? "Pronta" : "Aguardando";
  venda.itens[indexItem].status_producao = novoStatus;

  // --- LÓGICA AUTOMÁTICA: SE TUDO ESTIVER PRONTO, MARCA PEDIDO COMO PRONTO ---
  const todosProntos = venda.itens.every((i) => i.status_producao === "Pronta");
  if (todosProntos && venda.status_pedido === "Pendente") {
    venda.status_pedido = "Pronta (Aguardando Retirada)"; // Ou outro status que preferir
    alert("🎉 Todas as peças prontas! Status do pedido atualizado.");
  }
  // -----------------------------------------------------------------------------

  try {
    await fetch(`http://localhost:3000/api/vendas/${idMongo}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(venda),
    });
    carregarDados(); // Recarrega para pintar as cores certas
  } catch (erro) {
    checkbox.checked = !checkbox.checked; // Desfaz se der erro
    alert("Erro ao salvar item.");
  }
}

function renderizarLista() {
  const container = document.getElementById("ordersList");
  container.innerHTML = "";

  const inicio = (PAGINA_ATUAL - 1) * ITENS_POR_PAGINA;
  const itensPagina = VENDAS_FILTRADAS.slice(inicio, inicio + ITENS_POR_PAGINA);

  // Paginação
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

    // Dropdown de Status (Substitui o badge fixo na visualização)
    // Você pode editar as opções aqui
    const selectStatus = `
            <select onchange="atualizarStatusPedido('${venda._id}', this.value)" 
                    style="padding: 5px; border-radius: 5px; border: 1px solid #ccc; background-color: ${statusInfo.corFundo}; cursor: pointer;">
                <option value="Pendente" ${venda.status_pedido === "Pendente" ? "selected" : ""}>Pendente</option>
                <option value="Entregue" ${venda.status_pedido === "Entregue" ? "selected" : ""}>Entregue</option>
                <option value="Cancelado" ${venda.status_pedido === "Cancelado" ? "selected" : ""}>Cancelado</option>
            </select>
        `;

    div.innerHTML = `
            <div class="order-header" onclick="toggleDetails(this)">
                <div><strong>${venda.id_pedido}</strong></div>
                <div>${venda.escola}</div>
                <div>${venda.responsaveis[0] || "-"}</div>
                <div>${formatarData(venda.data_criacao)}</div>
                <div class="${venda.pago ? "pago-sim" : "pago-nao"}">
                    ${venda.pago ? (venda.comanda ? "Comanda: " + venda.comanda : "Pago") : "Pendente"}
                </div>
                
                <div onclick="event.stopPropagation()">${selectStatus} <br><small style="font-size:0.7em">${statusInfo.texto}</small></div>
                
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
                         <a href="cadastro.html?id=${venda._id}" class="btn-action btn-edit" style="background:#ffc107; color:black; text-decoration:none; padding:5px 10px; border-radius:4px; font-size:13px; font-weight:bold;">✏️ Editar Completo</a>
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

function calcularStatusInteligente(venda) {
  const hoje = new Date();
  // Se status for finalizado, retorna cor fixa
  if (venda.status_pedido === "Entregue")
    return { texto: "", corFundo: "#cce5ff" }; // Azul claro
  if (venda.status_pedido === "Cancelado")
    return { texto: "", corFundo: "#e2e3e5" }; // Cinza

  // Lógica de dias passados para Pendentes
  const dataCriacao = new Date(venda.data_criacao);
  const diasPassados = Math.floor((hoje - dataCriacao) / (1000 * 60 * 60 * 24));

  // Verifica se todos os itens estão prontos
  const tudoPronto = venda.itens.every((i) => i.status_producao === "Pronta");

  if (tudoPronto) {
    return { texto: "Pronto para entrega", corFundo: "#d1e7dd" }; // Verde claro
  }

  if (diasPassados > 30)
    return { texto: `${diasPassados} dias`, corFundo: "#f8d7da" }; // Vermelho claro
  return { texto: `${diasPassados} dias`, corFundo: "#fff3cd" }; // Amarelo claro
}

// ... (Mantenha aplicarFiltros, formatarData, mudarPagina, toggleDetails, toggleHelp, deletarVenda IGUAIS) ...
// (Só certifique-se de que a função aplicarFiltros está no arquivo, ela não muda)
