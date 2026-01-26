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

// --- CARREGAR DADOS (MODO EDIÇÃO) ---
async function carregarDadosParaEdicao(id) {
  try {
    const res = await fetch(`http://localhost:3000/api/vendas/${id}`);
    const venda = await res.json();

    // 1. Campos Simples
    document.getElementById("id_pedido").value = venda.id_pedido;
    document.getElementById("escola").value = venda.escola || "";
    // Formatar data para o input (YYYY-MM-DD)
    if (venda.data_criacao)
      document.getElementById("data_criacao").value =
        venda.data_criacao.split("T")[0];

    document.getElementById("status_pedido").value = venda.status_pedido;

    document.getElementById("pago").checked = venda.pago;
    if (venda.pago) {
      toggleComanda(); // Mostra o campo
      document.getElementById("comanda").value = venda.comanda || "";
    }

    // 2. Listas Dinâmicas (Limpar e Recriar)

    // Responsáveis
    document.getElementById("containerResponsaveis").innerHTML = "";
    venda.responsaveis.forEach((resp) => {
      addResponsavel(resp); // Passamos o valor para a função criar já preenchido
    });
    if (venda.responsaveis.length === 0) addResponsavel();

    // Telefones
    document.getElementById("containerTelefones").innerHTML = "";
    venda.telefones.forEach((tel) => {
      addTelefone(tel);
    });
    if (venda.telefones.length === 0) addTelefone();

    // Datas Contato
    document.getElementById("containerDatas").innerHTML = "";
    if (venda.datas_contato && venda.datas_contato.length > 0) {
      venda.datas_contato.forEach((data) => {
        addDataContato(data.split("T")[0]);
      });
    }

    // 3. Itens
    document.getElementById("listaItens").innerHTML = "";
    venda.itens.forEach((item) => {
      adicionarItem(item); // Passamos o objeto item inteiro
    });
  } catch (erro) {
    alert("Erro ao carregar venda: " + erro);
  }
}

// --- FUNÇÕES DE INTERFACE (ADAPTADAS PARA RECEBER VALOR) ---

function criarInputDinamico(
  containerId,
  placeholder,
  type = "text",
  maskFunction = null,
  valorInicial = "",
) {
  const container = document.getElementById(containerId);
  const div = document.createElement("div");
  div.classList.add("input-group");

  const input = document.createElement("input");
  input.type = type;
  input.placeholder = placeholder;
  input.value = valorInicial; // Preenche se vier do banco
  input.required = false; // Flexibilizar para edição

  if (maskFunction) {
    input.addEventListener("input", (e) => maskFunction(e.target));
    input.addEventListener("blur", (e) => maskFunction(e.target, true));
  }

  const btnRem = document.createElement("button");
  btnRem.type = "button";
  btnRem.innerText = "X";
  btnRem.classList.add("btn-small", "btn-remove");
  btnRem.onclick = () => div.remove();

  div.appendChild(input);
  div.appendChild(btnRem);
  container.appendChild(div);
}

function addResponsavel(valor = "") {
  criarInputDinamico(
    "containerResponsaveis",
    "Nome do Responsável",
    "text",
    null,
    valor,
  );
}

function addTelefone(valor = "") {
  criarInputDinamico(
    "containerTelefones",
    "(85) 9.XXXX-XXXX",
    "tel",
    mascaraTelefone,
    valor,
  );
}

function addDataContato(valor = "") {
  criarInputDinamico("containerDatas", "", "date", null, valor);
}

// --- ITENS (ADAPTADO) ---
function adicionarItem(dados = null) {
  const container = document.getElementById("listaItens");
  const div = document.createElement("div");
  div.classList.add("item-card");

  // Se vier dados do banco, usa eles. Se não, string vazia.
  const peca = dados ? dados.peca : "";
  const genero = dados ? dados.genero : "uni";
  const tamanho = dados ? dados.tamanho : "";
  const qtd = dados ? dados.quantidade : 1;
  const status = dados ? dados.status_producao : "Aguardando";
  const obs = dados ? dados.observacoes : "";

  div.innerHTML = `
        <button type="button" class="btn-del-item" onclick="this.parentElement.remove()">🗑</button>
        <div class="row">
            <div class="col">
                <label>Peça:</label>
                <input type="text" class="item-peca" value="${peca}" required placeholder="Ex: Calça Helanca">
            </div>
            <div class="col" style="max-width: 120px;">
                <label>Gênero:</label>
                <select class="item-genero">
                    <option value="uni" ${genero === "uni" ? "selected" : ""}>Unissex</option>
                    <option value="mas" ${genero === "mas" ? "selected" : ""}>Masc</option>
                    <option value="fem" ${genero === "fem" ? "selected" : ""}>Fem</option>
                </select>
            </div>
            <div class="col" style="max-width: 100px;">
                <label>Tam:</label>
                <input type="text" class="item-tamanho" value="${tamanho}" required>
            </div>
            <div class="col" style="max-width: 80px;">
                <label>Qtd:</label>
                <input type="number" class="item-qtd" value="${qtd}" required min="1">
            </div>
        </div>
        <div class="row">
            <div class="col">
                <label>Status Produção:</label>
                <select class="item-status" style="background:#fff3cd">
                    <option value="Aguardando" ${status === "Aguardando" ? "selected" : ""}>⏳ Aguardando</option>
                    <option value="Pronta" ${status === "Pronta" ? "selected" : ""}>✅ Pronta</option>
                </select>
            </div>
            <div class="col" style="flex: 2;">
                <label>Observações / Ajustes:</label>
                <input type="text" class="item-obs" value="${obs}" placeholder="Ex: Fazer bainha mais curta...">
            </div>
        </div>
    `;
  container.appendChild(div);
}

// --- MÁSCARAS E AUXILIARES (IGUAIS AO ANTERIOR) ---
function mascaraTelefone(input, isBlur = false) {
  let value = input.value.replace(/\D/g, "");
  if (isBlur && value.length > 0 && value.length < 8) {
    input.style.borderColor = "red";
    return;
  }
  input.style.borderColor = "#ccc";
  if (value.length === 8 || (value.length === 9 && value[0] === "9"))
    value = "85" + value;
  if (value.length > 11) value = value.slice(0, 11);

  let formatted = "";
  if (value.length > 0) formatted = "(" + value.substring(0, 2);
  if (value.length > 2) formatted += ") " + value.substring(2, 3);
  if (value.length > 3) formatted += "." + value.substring(3, 7);
  if (value.length > 7) formatted += "-" + value.substring(7, 11);
  input.value = formatted;
}

function toggleComanda() {
  const isPago = document.getElementById("pago").checked;
  const divComanda = document.getElementById("divComanda");
  if (isPago) divComanda.classList.remove("hidden");
  else divComanda.classList.add("hidden");
}

// --- ENVIO DO FORMULÁRIO (INTELIGENTE) ---
document
  .getElementById("formEncomenda")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    // Coleta dados (Igual ao anterior)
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
      responsaveis: responsaveis,
      telefones: telefones,
      pago: document.getElementById("pago").checked,
      comanda: document.getElementById("comanda").value,
      status_pedido: document.getElementById("status_pedido").value,
      datas_contato: datasContato,
      itens: itens,
    };

    // --- DECISÃO: CRIAR OU ATUALIZAR? ---
    let url = "http://localhost:3000/api/vendas";
    let method = "POST";

    if (ID_EDICAO) {
      url = `http://localhost:3000/api/vendas/${ID_EDICAO}`;
      method = "PUT"; // Método de atualização
    }

    try {
      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        alert(ID_EDICAO ? "✅ Pedido atualizado!" : "✅ Encomenda salva!");
        window.location.href = "dashboard.html"; // Volta pro painel
      } else {
        const err = await res.json();
        alert("❌ Erro: " + err.error);
      }
    } catch (erro) {
      alert("Erro de conexão: " + erro.message);
    }
  });
