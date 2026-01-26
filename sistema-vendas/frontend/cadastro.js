// Variável global para saber se estamos editando
let ID_EDICAO = null;

document.addEventListener("DOMContentLoaded", async () => {
  // Verifica se tem ID na URL
  const params = new URLSearchParams(window.location.search);
  ID_EDICAO = params.get("id");

  const btnPrincipal = document.getElementById("btnSalvarPrincipal");
  const tituloPagina = document.querySelector("h1");

  if (ID_EDICAO) {
    // MODO EDIÇÃO
    tituloPagina.innerText = "✏️ Editar Encomenda";
    btnPrincipal.innerText = "🔄 ATUALIZAR ENCOMENDA"; // Texto solicitado
    btnPrincipal.style.backgroundColor = "#ffc107"; // Amarelo
    btnPrincipal.style.color = "#000";

    await carregarDadosParaEdicao(ID_EDICAO);
  } else {
    // MODO CRIAÇÃO
    tituloPagina.innerText = "📝 Nova Venda";
    btnPrincipal.innerText = "💾 SALVAR ENCOMENDA"; // Texto solicitado

    document.getElementById("data_criacao").valueAsDate = new Date();
    addResponsavel();
    addTelefone();
    adicionarItem();
  }
});

// ... (Mantenha as funções carregarDadosParaEdicao, criarInputDinamico, addResponsavel, etc. IGUAIS AO ANTERIOR) ...
// VOU REESCREVER APENAS A PARTE DO SUBMIT QUE É CRUCIAL

// ... (Funções auxiliares: adicionarItem, mascaraTelefone, toggleComanda mantêm-se iguais) ...

// Se precisar, copie as funções auxiliares do código anterior ou me peça.
// Abaixo, a lógica de envio corrigida:

document
  .getElementById("formEncomenda")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const responsaveis = Array.from(
      document.querySelectorAll("#containerResponsaveis input"),
    )
      .map((i) => i.value)
      .filter((v) => v);
    const telefones = Array.from(
      document.querySelectorAll("#containerTelefones input"),
    )
      .map((i) => i.value)
      .filter((v) => v);
    const datasContato = Array.from(
      document.querySelectorAll("#containerDatas input"),
    )
      .map((i) => i.value)
      .filter((v) => v);

    const itens = [];
    document.querySelectorAll(".item-card").forEach((card) => {
      itens.push({
        peca: card.querySelector(".item-peca").value,
        genero: card.querySelector(".item-genero").value,
        tamanho: card.querySelector(".item-tamanho").value,
        quantidade: parseInt(card.querySelector(".item-qtd").value),
        status_producao: card.querySelector(".item-status").value,
        observacoes: card.querySelector(".item-obs").value,
      });
    });

    if (itens.length === 0) {
      alert("Adicione pelo menos uma peça!");
      return;
    }

    const payload = {
      id_pedido: document.getElementById("id_pedido").value,
      escola: document.getElementById("escola").value,
      data_criacao: document.getElementById("data_criacao").value,
      responsaveis,
      telefones,
      datas_contato: datasContato,
      itens,
      pago: document.getElementById("pago").checked,
      comanda: document.getElementById("comanda").value,
      status_pedido: document.getElementById("status_pedido").value,
    };

    // LÓGICA DE DECISÃO DE ROTA
    let url = "http://localhost:3000/api/vendas";
    let method = "POST";

    if (ID_EDICAO) {
      // Se tem ID, é atualização!
      url = `http://localhost:3000/api/vendas/${ID_EDICAO}`;
      method = "PUT";
    }

    try {
      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        alert(
          ID_EDICAO
            ? "✅ Encomenda atualizada!"
            : "✅ Nova encomenda registrada!",
        );
        window.location.href = "dashboard.html";
      } else {
        const err = await res.json();
        alert("Erro: " + (err.error || "Erro desconhecido"));
      }
    } catch (erro) {
      alert("Erro de conexão: " + erro.message);
    }
  });

// --- REINCLUA AQUI AS FUNÇÕES AUXILIARES QUE JÁ EXISTIAM ---
// (carregarDadosParaEdicao, criarInputDinamico, addResponsavel, addTelefone, addDataContato, adicionarItem, mascaraTelefone, toggleComanda)
// Certifique-se de que "adicionarItem" apenas adiciona no DOM e não chama submit.
