// Função auxiliar para ordenar tamanhos (Do Maior para o Menor)
function compararTamanhosDecrescente(a, b) {
    const mapaLetras = { 'pp': 1, 'p': 2, 'm': 3, 'g': 4, 'gg': 5, 'xg': 6, 'exg': 7 };
    const valorA = mapaLetras[a.toLowerCase()] || parseFloat(a);
    const valorB = mapaLetras[b.toLowerCase()] || parseFloat(b);

    if (valorA && valorB) return valorB - valorA;
    return b.localeCompare(a, undefined, { numeric: true });
}

async function gerarRelatorioHierarquico() {
    try {
        // --- MUDANÇA 1: Busca do servidor Node.js ---
        const response = await fetch("http://localhost:3000/api/vendas");
        const listaPedidos = await response.json();
        
        // Filtra apenas pedidos PENDENTES ou EM PRODUÇÃO (opcional, mas recomendado para corte)
        // Se quiser ver tudo, remova a linha abaixo.
        const pedidosAtivos = listaPedidos.filter(p => p.status_pedido !== 'Cancelado' && p.status_pedido !== 'Entregue');

        const relatorio = {};
        
        for (const pedido of pedidosAtivos) {
            const escola = pedido.escola;
            if (!relatorio[escola]) relatorio[escola] = {};
            
            for (const roupa of pedido.itens) {
                // Se a peça já estiver pronta, não precisa aparecer no relatório de corte?
                // Descomente abaixo se quiser esconder peças prontas:
                // if (roupa.status_producao === 'Pronta') continue;

                const nomePeca = roupa.peca;
                if (!relatorio[escola][nomePeca]) relatorio[escola][nomePeca] = {};
                
                const chaveVariacao = `${roupa.genero}|${roupa.tamanho}`;
                
                // --- MUDANÇA 2: Soma a quantidade salva no banco ---
                if (relatorio[escola][nomePeca][chaveVariacao]) {
                    relatorio[escola][nomePeca][chaveVariacao] += roupa.quantidade;
                } else {
                    relatorio[escola][nomePeca][chaveVariacao] = roupa.quantidade;
                }
            }
        }
        
        // --- RENDERIZAÇÃO (Mantida quase igual, só ajustando classes) ---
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
            
            for (const nomePeca of pecasOrdenadas) {
                const pecaDiv = document.createElement("div");
                pecaDiv.classList.add("peca-div");
                
                const variacoesObj = pecasDaEscola[nomePeca];
                let totalPeca = 0;
                
                let listaVariacoes = Object.keys(variacoesObj).map(chave => {
                    const [genero, tamanho] = chave.split('|');
                    const qtd = variacoesObj[chave];
                    totalPeca += qtd;
                    return { genero, tamanho, qtd };
                });

                listaVariacoes.sort((a, b) => {
                    if (a.genero !== b.genero) return a.genero.localeCompare(b.genero);
                    return compararTamanhosDecrescente(a.tamanho, b.tamanho);
                });

                const tituloPeca = document.createElement("h3");
                tituloPeca.innerHTML = `${nomePeca} <span class="total-badge">Total: ${totalPeca}</span>`;
                pecaDiv.appendChild(tituloPeca);
                
                const tabela = document.createElement("table");
                tabela.classList.add("tabela-variacoes");
                tabela.innerHTML = `<thead><tr><th>Gen</th><th>Tam</th><th>Qtd</th></tr></thead><tbody></tbody>`;
                const tbody = tabela.querySelector("tbody");
                
                const contagemGeneros = {};
                listaVariacoes.forEach(item => {
                    contagemGeneros[item.genero] = (contagemGeneros[item.genero] || 0) + 1;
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
        
        // Limpa e adiciona (para não duplicar se rodar de novo)
        const container = document.getElementById('relatorio-container');
        container.innerHTML = '';
        container.appendChild(mainDiv);

    } catch (erro) {
        console.error("Erro:", erro);
        alert("Erro ao carregar relatório. O servidor está rodando?");
    }
}

gerarRelatorioHierarquico();