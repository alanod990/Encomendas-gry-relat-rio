// Função auxiliar para ordenar tamanhos
function compararTamanhosDecrescente(a, b) {
    const mapaLetras = { 'pp': 1, 'p': 2, 'm': 3, 'g': 4, 'gg': 5, 'xg': 6, 'exg': 7 };
    const valorA = mapaLetras[a.toLowerCase()] || parseFloat(a);
    const valorB = mapaLetras[b.toLowerCase()] || parseFloat(b);

    if (valorA && valorB) return valorB - valorA;
    return b.localeCompare(a, undefined, { numeric: true });
}

async function gerarRelatorioHierarquico() {
    try {
        const response = await fetch("http://localhost:3000/api/vendas");
        const listaPedidos = await response.json();
        
        // Filtra pedidos ativos
        const pedidosAtivos = listaPedidos.filter(p => 
            p.status_pedido !== 'Cancelado' && 
            p.status_pedido !== 'Entregue'
        );

        // Estruturas de dados separadas
        const relatorioPadrao = {};
        const relatorioCustom = {}; // Para peças com observações
        
        for (const pedido of pedidosAtivos) {
            const escola = pedido.escola;
            if (!relatorioPadrao[escola]) relatorioPadrao[escola] = {};
            if (!relatorioCustom[escola]) relatorioCustom[escola] = {};
            
            for (const roupa of pedido.itens) {
                // Ignora peças já prontas
                if (roupa.status_producao === 'Pronta') continue;

                const nomePeca = roupa.peca;
                const temObs = roupa.observacoes && roupa.observacoes.trim() !== '' && roupa.observacoes !== '---';

                if (temObs) {
                    // --- ROTA CUSTOMIZADA (COM OBS) ---
                    if (!relatorioCustom[escola][nomePeca]) relatorioCustom[escola][nomePeca] = [];
                    
                    // Adiciona na lista de especiais mantendo a observação
                    relatorioCustom[escola][nomePeca].push({
                        genero: roupa.genero,
                        tamanho: roupa.tamanho,
                        qtd: roupa.quantidade,
                        obs: roupa.observacoes,
                        responsavel: pedido.responsaveis[0] || '?' // Útil para tirar dúvida
                    });

                } else {
                    // --- ROTA PADRÃO (SEM OBS) ---
                    if (!relatorioPadrao[escola][nomePeca]) relatorioPadrao[escola][nomePeca] = {};
                    
                    const chaveVariacao = `${roupa.genero}|${roupa.tamanho}`;
                    if (relatorioPadrao[escola][nomePeca][chaveVariacao]) {
                        relatorioPadrao[escola][nomePeca][chaveVariacao] += roupa.quantidade;
                    } else {
                        relatorioPadrao[escola][nomePeca][chaveVariacao] = roupa.quantidade;
                    }
                }
            }
        }
        
        // --- RENDERIZAÇÃO ---
        const mainDiv = document.createElement("div");
        mainDiv.classList.add("main-div");
        
        // Pega todas as escolas que tem algo (padrão ou custom)
        const todasEscolas = new Set([...Object.keys(relatorioPadrao), ...Object.keys(relatorioCustom)]);
        const escolasOrdenadas = Array.from(todasEscolas).sort();
        
        for (const escola of escolasOrdenadas) {
            const escolaDiv = document.createElement("div");
            escolaDiv.classList.add("escola-div");
            
            const tituloEscola = document.createElement("h2");
            tituloEscola.innerText = escola;
            escolaDiv.appendChild(tituloEscola);
            
            // Pega todas as peças dessa escola (padrão + custom)
            const pecasPadrao = relatorioPadrao[escola] || {};
            const pecasCustom = relatorioCustom[escola] || {};
            const todasPecas = new Set([...Object.keys(pecasPadrao), ...Object.keys(pecasCustom)]);
            const pecasOrdenadas = Array.from(todasPecas).sort();

            if (pecasOrdenadas.length === 0) {
                escolaDiv.innerHTML += '<p style="color:#999; font-style:italic;">Nada pendente.</p>';
            }

            for (const nomePeca of pecasOrdenadas) {
                const pecaDiv = document.createElement("div");
                pecaDiv.classList.add("peca-div");
                
                // Título da Peça
                const tituloPeca = document.createElement("h3");
                tituloPeca.innerText = nomePeca;
                pecaDiv.appendChild(tituloPeca);

                // 1. DESENHA TABELA PADRÃO (SE HOUVER)
                if (pecasPadrao[nomePeca] && Object.keys(pecasPadrao[nomePeca]).length > 0) {
                    const variacoesObj = pecasPadrao[nomePeca];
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

                    // Adiciona badge de total no título
                    tituloPeca.innerHTML += ` <span class="total-badge">Faltam: ${totalPeca}</span>`;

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
                }

                // 2. DESENHA TABELA CUSTOMIZADA (SE HOUVER)
                if (pecasCustom[nomePeca] && pecasCustom[nomePeca].length > 0) {
                    const listaCustom = pecasCustom[nomePeca];
                    
 //                   const avisoDiv = document.createElement("div");
 //                   avisoDiv.classList.add("custom-alert");
 //                   avisoDiv.innerHTML = "⚠️ Peças com Medidas/Obs Especiais";
 //                   pecaDiv.appendChild(avisoDiv);

                    const tabelaCustom = document.createElement("table");
                    tabelaCustom.classList.add("tabela-variacoes", "tabela-custom");
                    // Adicionei coluna Qtd também pois pode haver 2 peças iguais com o mesmo ajuste
                    tabelaCustom.innerHTML = `
                        <thead>
                            <tr style="background-color: #f8d7da;">
                                <th>Gen</th>
                                <th>Tam</th>
                                <th>Qtd</th>
                                <th>Ajuste</th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    `;
                    
                    const tbodyCustom = tabelaCustom.querySelector("tbody");
                    
                    listaCustom.forEach(item => {
                        const tr = document.createElement("tr");
                        tr.innerHTML = `
                            <td>${item.genero.toUpperCase()}</td>
                            <td>${item.tamanho}</td>
                            <td style="font-weight:bold">${item.qtd}</td>
                            <td style="text-align:left; padding-left:8px; color: #721c24;">
                                <strong>${item.obs}</strong> <br>
                                <span style="font-size:0.7em; color:#666;">(Cliente: ${item.responsavel})</span>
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
        
        const container = document.getElementById('relatorio-container');
        container.innerHTML = '';
        
        if (todasEscolas.size === 0) {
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