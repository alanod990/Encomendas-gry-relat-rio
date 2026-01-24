// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', () => {
    // Define data de hoje como padrão
    document.getElementById('data_criacao').valueAsDate = new Date();
    
    // Adiciona o primeiro campo de responsável e telefone por padrão
    addResponsavel();
    addTelefone();
});

// --- FUNÇÕES DE CAMPOS DINÂMICOS ---

function criarInputDinamico(containerId, placeholder, type = 'text', maskFunction = null) {
    const container = document.getElementById(containerId);
    const div = document.createElement('div');
    div.classList.add('input-group');
    
    const input = document.createElement('input');
    input.type = type;
    input.placeholder = placeholder;
    input.required = true; // Obrigatório ter pelo menos 1 preenchido se não for removido
    
    if (maskFunction) {
        input.addEventListener('input', (e) => maskFunction(e.target));
        input.addEventListener('blur', (e) => maskFunction(e.target, true)); // Validação final ao sair
    }

    const btnRem = document.createElement('button');
    btnRem.type = 'button';
    btnRem.innerText = 'X';
    btnRem.classList.add('btn-small', 'btn-remove');
    btnRem.onclick = () => {
        // Só remove se tiver mais de um campo, para não ficar vazio
        if (container.children.length > 1) div.remove();
        else input.value = ''; // Se for o último, só limpa
    };

    div.appendChild(input);
    div.appendChild(btnRem);
    container.appendChild(div);
}

function addResponsavel() {
    criarInputDinamico('containerResponsaveis', 'Nome do Responsável');
}

function addTelefone() {
    criarInputDinamico('containerTelefones', '(85) 9.XXXX-XXXX', 'tel', mascaraTelefone);
}

function addDataContato() {
    criarInputDinamico('containerDatas', '', 'date');
}

// --- MÁSCARA E VALIDAÇÃO DE TELEFONE ---
function mascaraTelefone(input, isBlur = false) {
    let value = input.value.replace(/\D/g, ''); // Remove tudo que não é número

    // Validação básica ao sair do campo (Blur)
    if (isBlur) {
        if (value.length < 8) {
            alert('Número de telefone parece inválido (muito curto).');
            input.style.borderColor = 'red';
            return;
        } else {
            input.style.borderColor = '#ccc';
        }
    }

    // Auto-complete DDD 85
    // Se o usuário digitou 8 ou 9 números e o primeiro não é 0 (DDD), assume 85
    if (value.length === 8 || (value.length === 9 && value[0] === '9')) {
        value = '85' + value;
    }

    // Formatação (85) 9.XXXX-XXXX
    if (value.length > 11) value = value.slice(0, 11); // Limita a 11 dígitos

    let formatted = '';
    if (value.length > 0) formatted = '(' + value.substring(0, 2);
    if (value.length > 2) formatted += ') ' + value.substring(2, 3);
    if (value.length > 3) formatted += '.' + value.substring(3, 7);
    if (value.length > 7) formatted += '-' + value.substring(7, 11);

    input.value = formatted;
}

// --- CONTROLE DE COMANDA ---
function toggleComanda() {
    const isPago = document.getElementById('pago').checked;
    const divComanda = document.getElementById('divComanda');
    const inputComanda = document.getElementById('comanda');
    
    if (isPago) {
        divComanda.classList.remove('hidden');
        inputComanda.required = true;
    } else {
        divComanda.classList.add('hidden');
        inputComanda.required = false;
        inputComanda.value = '';
    }
}

// --- ITENS DA ENCOMENDA ---
function adicionarItem() {
    const container = document.getElementById('listaItens');
    const div = document.createElement('div');
    div.classList.add('item-card');

    div.innerHTML = `
        <button type="button" class="btn-del-item" onclick="this.parentElement.remove()">🗑</button>
        <div class="row">
            <div class="col">
                <label>Peça:</label>
                <input type="text" class="item-peca" required placeholder="Ex: Calça Helanca">
            </div>
            <div class="col" style="max-width: 120px;">
                <label>Gênero:</label>
                <select class="item-genero">
                    <option value="uni">Unissex</option>
                    <option value="mas">Masc</option>
                    <option value="fem">Fem</option>
                </select>
            </div>
            <div class="col" style="max-width: 100px;">
                <label>Tam:</label>
                <input type="text" class="item-tamanho" required>
            </div>
            <div class="col" style="max-width: 80px;">
                <label>Qtd:</label>
                <input type="number" class="item-qtd" value="1" required min="1">
            </div>
        </div>
        <div class="row">
            <div class="col">
                <label>Status Produção:</label>
                <select class="item-status" style="background:#fff3cd">
                    <option value="Aguardando">⏳ Aguardando</option>
                    <option value="Pronta">✅ Pronta</option>
                </select>
            </div>
            <div class="col" style="flex: 2;">
                <label>Observações / Ajustes:</label>
                <input type="text" class="item-obs" placeholder="Ex: Fazer bainha mais curta...">
            </div>
        </div>
    `;
    container.appendChild(div);
}

// --- ENVIO DO FORMULÁRIO ---
document.getElementById('formEncomenda').addEventListener('submit', async (e) => {
    e.preventDefault();

    // Coleta listas dinâmicas
    const responsaveis = Array.from(document.querySelectorAll('#containerResponsaveis input')).map(i => i.value).filter(v => v);
    const telefones = Array.from(document.querySelectorAll('#containerTelefones input')).map(i => i.value).filter(v => v);
    const datasContato = Array.from(document.querySelectorAll('#containerDatas input')).map(i => i.value).filter(v => v);

    // Coleta itens
    const itens = [];
    document.querySelectorAll('.item-card').forEach(card => {
        itens.push({
            peca: card.querySelector('.item-peca').value,
            genero: card.querySelector('.item-genero').value,
            tamanho: card.querySelector('.item-tamanho').value,
            quantidade: parseInt(card.querySelector('.item-qtd').value),
            status_producao: card.querySelector('.item-status').value,
            observacoes: card.querySelector('.item-obs').value
        });
    });

    if (itens.length === 0) {
        alert('Adicione pelo menos uma peça ao pedido!');
        return;
    }

    // Monta Objeto Final
    const payload = {
        id_pedido: document.getElementById('id_pedido').value,
        escola: document.getElementById('escola').value,
        data_criacao: document.getElementById('data_criacao').value,
        responsaveis: responsaveis,
        telefones: telefones,
        pago: document.getElementById('pago').checked,
        comanda: document.getElementById('comanda').value,
        status_pedido: document.getElementById('status_pedido').value,
        datas_contato: datasContato,
        itens: itens
    };

    try {
        const res = await fetch('http://localhost:3000/api/vendas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            alert('✅ Encomenda salva com sucesso!');
            location.reload(); // Limpa tudo para a próxima
        } else {
            const err = await res.json();
            alert('❌ Erro: ' + err.error);
        }
    } catch (erro) {
        alert('Erro de conexão: ' + erro.message);
    }
});