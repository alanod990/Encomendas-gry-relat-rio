let TODAS_VENDAS = []; // Guarda tudo na memória
let VENDAS_FILTRADAS = []; // Guarda o resultado da busca
let PAGINA_ATUAL = 1;
const ITENS_POR_PAGINA = 20; // Limite para não pesar a renderização

// --- INICIALIZAÇÃO ---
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

// codigo do gemini começa aqui

// --- FUNÇÕES DE ATUALIZAÇÃO RÁPIDA (NOVAS) ---

// 1. Alternar Status do PEDIDO Inteiro
async function atualizarStatusPedido(idMongo, novoStatus) {
    // Acha a venda na memória local primeiro
    const venda = TODAS_VENDAS.find(v => v._id === idMongo);
    if (!venda) return;

    venda.status_pedido = novoStatus; // Atualiza visualmente logo (Otimista)

    try {
        await fetch(`http://localhost:3000/api/vendas/${idMongo}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(venda)
        });
        // Não precisa dar alert, só recarrega pra confirmar visual
        carregarDados(); 
    } catch (erro) {
        alert("Erro ao atualizar status: " + erro);
    }
}

// 2. Alternar Status de um ITEM (Checkbox)
async function toggleItemStatus(idMongo, indexItem, checkbox) {
    const venda = TODAS_VENDAS.find(v => v._id === idMongo);
    if (!venda) return;

    // Muda o status no objeto local
    const novoStatus = checkbox.checked ? 'Pronta' : 'Aguardando';
    venda.itens[indexItem].status_producao = novoStatus;

    // --- LÓGICA AUTOMÁTICA: SE TUDO ESTIVER PRONTO, MARCA PEDIDO COMO PRONTO ---
    const todosProntos = venda.itens.every(i => i.status_producao === 'Pronta');
    if (todosProntos && venda.status_pedido === 'Pendente') {
        venda.status_pedido = 'Pronta (Aguardando Retirada)'; // Ou outro status que preferir
        alert("🎉 Todas as peças prontas! Status do pedido atualizado.");
    }
    // -----------------------------------------------------------------------------

    try {
        await fetch(`http://localhost:3000/api/vendas/${idMongo}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(venda)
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
    const totalPaginas = Math.ceil(VENDAS_FILTRADAS.length / ITENS_POR_PAGINA) || 1;
    document.getElementById("pageInfo").innerText = `Página ${PAGINA_ATUAL} de ${totalPaginas}`;
    document.getElementById("btnPrev").disabled = PAGINA_ATUAL === 1;
    document.getElementById("btnNext").disabled = PAGINA_ATUAL === totalPaginas;

    if (itensPagina.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding:20px;">Nenhum pedido encontrado.</p>';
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
                <option value="Pendente" ${venda.status_pedido === 'Pendente' ? 'selected' : ''}>Pendente</option>
                <option value="Entregue" ${venda.status_pedido === 'Entregue' ? 'selected' : ''}>Entregue</option>
                <option value="Cancelado" ${venda.status_pedido === 'Cancelado' ? 'selected' : ''}>Cancelado</option>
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
                    ${venda.itens.map((item, index) => `
                        <tr style="${item.status_producao === 'Pronta' ? 'background-color: #d1e7dd;' : ''}">
                            <td style="text-align:center; padding:5px; border-bottom:1px solid #ddd;">
                                <input type="checkbox" 
                                    style="width: 18px; height: 18px; cursor:pointer;"
                                    ${item.status_producao === 'Pronta' ? 'checked' : ''} 
                                    onchange="toggleItemStatus('${venda._id}', ${index}, this)">
                            </td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.peca}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.genero}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.tamanho}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.quantidade}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd; font-style:italic; color:#666;">${item.observacoes || ""}</td>
                        </tr>
                    `).join("")}
                </table>
            </div>
        `;
        container.appendChild(div);
    });
}

function calcularStatusInteligente(venda) {
    const hoje = new Date();
    // Se status for finalizado, retorna cor fixa
    if (venda.status_pedido === 'Entregue') return { texto: '', corFundo: '#cce5ff' }; // Azul claro
    if (venda.status_pedido === 'Cancelado') return { texto: '', corFundo: '#e2e3e5' }; // Cinza

    // Lógica de dias passados para Pendentes
    const dataCriacao = new Date(venda.data_criacao);
    const diasPassados = Math.floor((hoje - dataCriacao) / (1000 * 60 * 60 * 24));
    
    // Verifica se todos os itens estão prontos
    const tudoPronto = venda.itens.every(i => i.status_producao === 'Pronta');
    
    if (tudoPronto) {
        return { texto: 'Pronto para entrega', corFundo: '#d1e7dd' }; // Verde claro
    }

    if (diasPassados > 30) return { texto: `${diasPassados} dias`, corFundo: '#f8d7da' }; // Vermelho claro
    return { texto: `${diasPassados} dias`, corFundo: '#fff3cd' }; // Amarelo claro
}

// codigo do gemini termina aqui

// --- LÓGICA DE FILTRO AVANÇADO (POWER SEARCH) ---
function aplicarFiltros(texto) {
  const termos = texto.toLowerCase().split(" "); // Divide por espaços

  VENDAS_FILTRADAS = TODAS_VENDAS.filter((venda) => {
    // Para cada venda, verificamos se ela atende a TODOS os termos digitados
    return termos.every((termo) => {
      if (!termo) return true; // Ignora espaços vazios

      // Lógica de Sintaxe (ex: "id:123")
      if (termo.includes(":")) {
        const [chave, valor] = termo.split(":");

        // Mapeamento dos seus campos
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

      // Busca Fuzzy (Geral) - Procura em tudo se não tiver ":"
      const textoGeral = JSON.stringify(venda).toLowerCase();
      return textoGeral.includes(termo);
    });
  });

  PAGINA_ATUAL = 1; // Volta para a primeira página ao pesquisar
  renderizarLista();
}

// --- RENDERIZAÇÃO E PAGINAÇÃO ---
function renderizarLista() {
  const container = document.getElementById("ordersList");
  container.innerHTML = "";

  // Cálculo da Paginação
  const inicio = (PAGINA_ATUAL - 1) * ITENS_POR_PAGINA;
  const fim = inicio + ITENS_POR_PAGINA;
  const itensPagina = VENDAS_FILTRADAS.slice(inicio, fim);

  // Atualiza botões
  const totalPaginas =
    Math.ceil(VENDAS_FILTRADAS.length / ITENS_POR_PAGINA) || 1;
  document.getElementById("pageInfo").innerText =
    `Página ${PAGINA_ATUAL} de ${totalPaginas}`;
  document.getElementById("btnPrev").disabled = PAGINA_ATUAL === 1;
  document.getElementById("btnNext").disabled = PAGINA_ATUAL === totalPaginas;

  // Criação dos Cards
  itensPagina.forEach((venda) => {
    const div = document.createElement("div");
    div.classList.add("order-card");

    // Processa status inteligente
    const statusInfo = calcularStatusInteligente(venda);

    div.innerHTML = `
            <div class="order-header" onclick="toggleDetails(this)">
                <div><strong>${venda.id_pedido}</strong></div>
                <div>${venda.escola}</div>
                <div>${venda.responsaveis[0] || "-"}</div>
                <div>${formatarData(venda.data_criacao)}</div>
                <div class="${venda.pago ? "pago-sim" : "pago-nao"}">
                    ${venda.pago ? (venda.comanda ? "Comanda: " + venda.comanda : "Pago") : "Pendente"}
                </div>
                <div><span class="status-badge ${statusInfo.classe}">${statusInfo.texto}</span></div>
                <div>▼</div>
            </div>
            
            <div class="order-details">
                <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                    <div>
                        <strong>Telefones:</strong> ${venda.telefones.join(", ")}<br>
                        <strong>Último Contato:</strong> ${venda.datas_contato.length > 0 ? formatarData(venda.datas_contato[venda.datas_contato.length - 1]) : "Nunca"}
                    </div>
                    <div style="text-align:right; display:flex; gap:10px; justify-content:flex-end;">
                         <button class="btn-action btn-delete" onclick="deletarVenda('${venda._id}')" style="background:#dc3545; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">🗑 Excluir</button>
                         
                         <a href="cadastro.html?id=${venda._id}" class="btn-action btn-edit" style="background:#ffc107; color:black; text-decoration:none; padding:5px 10px; border-radius:4px; font-size:13px; font-weight:bold;">✏️ Editar</a>
                    </div>
                </div>
                
                <table style="width:100%; border-collapse:collapse;">
                    <tr style="background:#eee;"><th>Peça</th><th>Gen</th><th>Tam</th><th>Qtd</th><th>Status</th><th>Obs</th></tr>
                    ${venda.itens
                      .map(
                        (item) => `
                        <tr>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.peca}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.genero}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.tamanho}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.quantidade}</td>
                            <td style="padding:5px; border-bottom:1px solid #ddd;">${item.status_producao === "Pronta" ? "✅" : "⏳"}</td>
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

// --- LÓGICA DE NEGÓCIO (STATUS) ---
function calcularStatusInteligente(venda) {
  const hoje = new Date();

  // 1. Se já acabou ou cancelou
  if (venda.status_pedido === "Entregue")
    return { texto: "Entregue", classe: "bg-entregue" };
  if (venda.status_pedido === "Cancelado")
    return { texto: "Cancelado", classe: "bg-cancelado" };

  // 2. Verifica produção (Se tem algo "Aguardando")
  const producaoCompleta = venda.itens.every(
    (i) => i.status_producao === "Pronta",
  );

  if (!producaoCompleta) {
    // INCOMPLETA: Conta dias desde criação
    const dataCriacao = new Date(venda.data_criacao);
    const diasPassados = Math.floor(
      (hoje - dataCriacao) / (1000 * 60 * 60 * 24),
    );

    let classe = "bg-pendente";
    if (diasPassados > 30) classe = "bg-atrasado"; // Exemplo: Alerta se passar de 30 dias

    return { texto: `Produção: ${diasPassados} dias`, classe: classe };
  } else {
    // COMPLETA, MAS NÃO ENTREGUE: Conta dias desde 1º contato ou aguardando
    if (venda.datas_contato.length > 0) {
      const primeiraData = new Date(venda.datas_contato[0]);
      const diasEspera = Math.floor(
        (hoje - primeiraData) / (1000 * 60 * 60 * 24),
      );
      return {
        texto: `Aguardando Retirada (${diasEspera} dias)`,
        classe: "bg-pronto",
      };
    } else {
      return { texto: "Pronta (Sem contato)", classe: "bg-pronto" };
    }
  }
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

function toggleHelp() {
  const box = document.getElementById("helpBox");
  box.style.display = box.style.display === "block" ? "none" : "block";
}

async function deletarVenda(id) {
  if (
    confirm(
      "Tem certeza que deseja apagar este pedido? Isso não pode ser desfeito.",
    )
  ) {
    try {
      const res = await fetch(`http://localhost:3000/api/vendas/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        alert("Pedido apagado!");
        carregarDados(); // Recarrega a lista
      } else {
        alert("Erro ao apagar.");
      }
    } catch (erro) {
      console.error(erro);
    }
  }
}