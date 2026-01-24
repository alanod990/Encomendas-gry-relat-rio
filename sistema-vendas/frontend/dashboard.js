let TODAS_VENDAS = []; // Guarda tudo na memória
let VENDAS_FILTRADAS = []; // Guarda o resultado da busca
let PAGINA_ATUAL = 1;
const ITENS_POR_PAGINA = 20; // Limite para não pesar a renderização

// --- INICIALIZAÇÃO ---
document.addEventListener("DOMContentLoaded", async () => {
  await carregarDados();

  // Escuta a digitação na busca (com pequeno delay para não travar)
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
    VENDAS_FILTRADAS = TODAS_VENDAS; // Começa exibindo tudo
    renderizarLista();
  } catch (erro) {
    console.error("Erro ao carregar:", erro);
    alert("Erro ao conectar com o servidor.");
  }
}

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