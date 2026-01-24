// Função auxiliar para ordenar tamanhos (Do Maior para o Menor)
// Tenta lidar com números (16, 14, 12) e letras básicas (GG, G, M, P)
function compararTamanhosDecrescente(a, b) {
    const mapaLetras = { 'pp': 1, 'p': 2, 'm': 3, 'g': 4, 'gg': 5, 'xg': 6, 'exg': 7 };
    
    const valorA = mapaLetras[a.toLowerCase()] || parseFloat(a);
    const valorB = mapaLetras[b.toLowerCase()] || parseFloat(b);

    // Se ambos forem números (ou mapeados), ordena decrescente
    if (valorA && valorB) {
        return valorB - valorA;
    }
    // Se não (ex: tamanhos mistos desconhecidos), usa ordem alfabética inversa
    return b.localeCompare(a, undefined, { numeric: true });
}

async function gerarRelatorioHierarquico() {
    try {
        const encomendasDB = await fetch("encomendadb.json");
        const listaPedidos = await encomendasDB.json();
        
        // 1. AGRUPAMENTO (Mantido similar, mas guardando genero e tamanho separados na chave)
        const relatorio = {};
        
        for (const pedido of listaPedidos) {
            const escola = pedido.escola;
            if (!relatorio[escola]) relatorio[escola] = {};
            
            for (const roupa of pedido.itens) {
                const nomePeca = roupa.peca;
                if (!relatorio[escola][nomePeca]) relatorio[escola][nomePeca] = {};
                
                // Usamos um separador "|" para facilitar a leitura depois
                const chaveVariacao = `${roupa.genero}|${roupa.tamanho}`;
                
                if (relatorio[escola][nomePeca][chaveVariacao]) {
                    relatorio[escola][nomePeca][chaveVariacao]++;
                } else {
                    relatorio[escola][nomePeca][chaveVariacao] = 1;
                }
            }
        }
        
        // 2. EXIBIÇÃO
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
                
                // -- FASE DE PREPARAÇÃO DOS DADOS DA TABELA --
                const variacoesObj = pecasDaEscola[nomePeca];
                
                // 1. Calculamos o TOTAL GERAL da peça
                let totalPeca = 0;
                
                // 2. Desestruturamos as chaves "genero|tamanho" em objetos para facilitar
                let listaVariacoes = Object.keys(variacoesObj).map(chave => {
                    const [genero, tamanho] = chave.split('|');
                    const qtd = variacoesObj[chave];
                    totalPeca += qtd; // Aproveita para somar no total
                    return { genero, tamanho, qtd };
                });

                // 3. Ordenamos primeiro por Gênero, depois por Tamanho (Decrescente)
                listaVariacoes.sort((a, b) => {
                    // Ordena gênero alfabeticamente (Fem -> Mas -> Uni)
                    if (a.genero !== b.genero) return a.genero.localeCompare(b.genero);
                    // Se gênero for igual, ordena tamanho decrescente
                    return compararTamanhosDecrescente(a.tamanho, b.tamanho);
                });

                // -- RENDERIZAÇÃO --
                
                // Título H3 + Total
                const tituloPeca = document.createElement("h3");
                tituloPeca.innerHTML = `${nomePeca} <span class="total-badge">Total: ${totalPeca}</span>`;
                pecaDiv.appendChild(tituloPeca);
                
                // Criar Tabela
                const tabela = document.createElement("table");
                tabela.classList.add("tabela-variacoes");
                
                // Cabeçalho da Tabela
                tabela.innerHTML = `
                    <thead>
                        <tr>
                            <th>Gen</th>
                            <th>Tam</th>
                            <th>Qtd</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                `;
                
                const tbody = tabela.querySelector("tbody");
                
                // Lógica de Mesclagem (Rowspan)
                // Precisamos saber quantas linhas cada gênero tem
                const contagemGeneros = {};
                listaVariacoes.forEach(item => {
                    contagemGeneros[item.genero] = (contagemGeneros[item.genero] || 0) + 1;
                });
                
                // Variável para controlar quando desenhar a célula do gênero
                const generosDesenhados = {}; 

                for (const item of listaVariacoes) {
                    const tr = document.createElement("tr");
                    
                    // Coluna Gênero (Só cria se ainda não foi desenhada para esse grupo)
                    if (!generosDesenhados[item.genero]) {
                        const tdGenero = document.createElement("td");
                        tdGenero.innerText = item.genero.toUpperCase(); // Ex: FEM, MAS
                        tdGenero.rowSpan = contagemGeneros[item.genero]; // Mescla X linhas
                        tdGenero.classList.add("coluna-genero"); // Para CSS vertical
                        tr.appendChild(tdGenero);
                        
                        generosDesenhados[item.genero] = true; // Marca como desenhado
                    }
                    
                    // Coluna Tamanho
                    const tdTam = document.createElement("td");
                    tdTam.innerText = item.tamanho;
                    tr.appendChild(tdTam);
                    
                    // Coluna Quantidade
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
        
        window.document.body.appendChild(mainDiv);
    } catch (erro) {
        console.log("Erro:", erro);
    }
}

gerarRelatorioHierarquico();