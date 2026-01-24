async function gerarRelatorioHierarquico() {
    try {
        const encomendasDB = await fetch("encomendadb.json");
        const listaPedidos = await encomendasDB.json();
        
        // 1. O GRANDE AGRUPADOR (A montagem do Armário)
        const relatorio = {};
        
        for (const pedido of listaPedidos) {
            const escola = pedido.escola; // Nível 1: Escola
            
            // Se a gaveta da escola não existe, cria ela vazia
            if (!relatorio[escola]) {
                relatorio[escola] = {};
            }
            
            for (const roupa of pedido.itens) {
                const nomePeca = roupa.peca; // Nível 2: Tipo da Peça
                
                // Se a pasta da peça não existe dentro dessa escola, cria ela
                if (!relatorio[escola][nomePeca]) {
                    relatorio[escola][nomePeca] = {};
                }
                
                // Nível 3: Variação (Gênero + Tamanho)
                const variacao = `${roupa.genero} ${roupa.tamanho}`;
                
                // Contagem
                if (relatorio[escola][nomePeca][variacao]) {
                    relatorio[escola][nomePeca][variacao]++;
                } else {
                    relatorio[escola][nomePeca][variacao] = 1;
                }
            }
        }
        
        // 2. A EXIBIÇÃO NA TELA (Abrindo as gavetas ordenadas)
        
        const mainDiv = document.createElement("div"); // Um container para segurar tudo
        mainDiv.classList.add("main-div")
        
        // LOOP 1: Escolas (Ordenadas)
        const escolasOrdenadas = Object.keys(relatorio).sort();
        
        for (const escola of escolasOrdenadas) {
            const escolaDiv = document.createElement("div");
            escolaDiv.classList.add("escola-div");
            mainDiv.appendChild(escolaDiv);
            // Cria o Título H2 da Escola
            const tituloEscola = document.createElement("h2");
            tituloEscola.innerText = escola;
            escolaDiv.appendChild(tituloEscola);
            
            // LOOP 2: Peças dentro dessa Escola (Ordenadas)
            const pecasDaEscola = relatorio[escola]; // Pega o conteúdo da gaveta
            const pecasOrdenadas = Object.keys(pecasDaEscola).sort();
            
            for (const nomePeca of pecasOrdenadas) {
                // cria o container para tipo de farda
                const pecaDiv = document.createElement("div");
                pecaDiv.classList.add("peca-div");
                escolaDiv.appendChild(pecaDiv);
                // Cria o Título H3 da Peça
                const tituloPeca = document.createElement("h3");
                tituloPeca.innerText = nomePeca;
                pecaDiv.appendChild(tituloPeca);
                
                // Cria a lista de variações
                const listaVariacoes = document.createElement("ul");
                pecaDiv.appendChild(listaVariacoes)
                
                // LOOP 3: Variações (Tamanhos) dentro da Peça
                const variacoesDaPeca = pecasDaEscola[nomePeca]; // Pega o conteúdo da pasta
                const variacoesOrdenadas = Object.keys(variacoesDaPeca).sort(new Intl.Collator('pt-BR', { numeric: true }).compare);
                
                for (const variacao of variacoesOrdenadas) {
                    const qtd = variacoesDaPeca[variacao];
                    
                    const item = document.createElement("li");
                    item.innerText = `${variacao} x${qtd}`;
                    
                    listaVariacoes.appendChild(item);
                }
            }
        }
        
        window.document.body.appendChild(mainDiv);
    } catch (erro) {
        console.log("Erro:", erro);
    }
}

gerarRelatorioHierarquico();
