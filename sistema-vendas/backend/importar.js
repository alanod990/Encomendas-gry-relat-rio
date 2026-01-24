const fs = require("fs");
const csv = require("csv-parser");
const mongoose = require("mongoose");

// --- 1. Conexão com o Banco ---
mongoose
  .connect("mongodb://127.0.0.1:27017/gry_confeccoes")
  .then(() => console.log("✅ Conectado ao MongoDB!"))
  .catch((err) => console.error("❌ Erro ao conectar:", err));

// --- 2. Definição do Schema (Cópia simplificada do server.js) ---
const EncomendaSchema = new mongoose.Schema({
  id_pedido: { type: String, required: true, unique: true },
  escola: String,
  data_criacao: Date,
  responsaveis: [String],
  telefones: [String],
  pago: Boolean,
  comanda: String,
  status_pedido: String,
  datas_contato: [Date],
  itens: [
    {
      peca: String,
      genero: String,
      tamanho: String,
      quantidade: Number,
      status_producao: String,
      observacoes: String,
    },
  ],
});
const Encomenda = mongoose.model("Encomenda", EncomendaSchema);

// --- 3. Função de Inteligência de Texto ---
// Tenta transformar "calça hel mas 12" em {peca: "calça hel", genero: "mas", tamanho: "12"}
function parsePecaString(textoCompleto) {
  if (!textoCompleto)
    return { peca: "Item desconhecido", genero: "uni", tamanho: "??" };

  const partes = textoCompleto.split(" ");
  let genero = "uni";
  let tamanho = "";
  let nomePecaParts = [];

  // Procura palavras chave de gênero
  const mapaGenero = {
    mas: "mas",
    fem: "fem",
    uni: "uni",
    masc: "mas",
    feminino: "fem",
  };

  partes.forEach((parte) => {
    const pLower = parte.toLowerCase();

    // Se for uma palavra de gênero conhecida
    if (mapaGenero[pLower]) {
      genero = mapaGenero[pLower];
    }
    // Se for um número ou tamanho comum (PP, P, M, G, GG, números)
    else if (parte.match(/^([0-9]+|PP|P|M|G|GG|XG)$/i)) {
      tamanho = parte;
    }
    // Se não for nenhum dos dois, faz parte do nome
    else {
      nomePecaParts.push(parte);
    }
  });

  // Se não achou tamanho, assume que a última palavra era o tamanho (ex: "moletom 14")
  if (!tamanho && nomePecaParts.length > 1) {
    tamanho = nomePecaParts.pop();
  }

  return {
    peca: nomePecaParts.join(" ").trim() || textoCompleto,
    genero: genero,
    tamanho: tamanho || "U", // U de Único se não achar
  };
}

// --- 4. Processamento do Arquivo ---
const pedidosMap = new Map(); // Vamos agrupar tudo aqui antes de salvar

console.log("⏳ Lendo arquivo CSV...");

fs.createReadStream("dados_antigos.csv")
  .pipe(csv())
  .on("data", (row) => {
    // Ajuste aqui os nomes exatos das colunas do seu CSV (Sensível a maiúsculas!)
    // Baseado no seu arquivo: ID, Peça, OBS, Escola, Responsável, Telefone, Data da encomenda, Pagamento, Comanda, Produção

    const id = row["ID"];
    if (!id) return; // Ignora linhas vazias

    // Se o pedido ainda não existe no mapa, cria a estrutura base
    if (!pedidosMap.has(id)) {
      // Tratamento de Data (Converter YYYY-MM-DD ou DD/MM/YYYY)
      let dataCriacao = new Date();
      if (row["Data da encomenda"])
        dataCriacao = new Date(row["Data da encomenda"]);

      // Tratamento de Status
      let status = "Pendente";
      if (row["Produção"] && row["Produção"].toUpperCase().includes("ENTREGUE"))
        status = "Entregue";
      if (
        row["Produção"] &&
        row["Produção"].toUpperCase().includes("CANCELADO")
      )
        status = "Cancelado";

      // Tratamento de Pagamento
      const pago = row["Pagamento"] === "TRUE";

      pedidosMap.set(id, {
        id_pedido: id,
        escola: row["Escola"] || "Não informada",
        responsavel: row["Responsável"] || "Cliente",
        telefone: row["Telefone"] || "",
        data_criacao: dataCriacao,
        pago: pago,
        comanda: row["Comanda"],
        status_pedido: status,
        itens: [],
      });
    }

    // Adiciona o ITEM ao pedido existente
    const dadosItem = parsePecaString(row["Peça"]);

    pedidosMap.get(id).itens.push({
      peca: dadosItem.peca,
      genero: dadosItem.genero,
      tamanho: dadosItem.tamanho,
      quantidade: 1, // Assumindo 1 por linha na planilha
      status_producao: row["Produção"] === "ENTREGUE" ? "Pronta" : "Aguardando",
      observacoes: row["OBS"] !== "---" ? row["OBS"] : "",
    });
  })
  .on("end", async () => {
    console.log(
      `\n📦 Processamento finalizado. Encontrados ${pedidosMap.size} pedidos únicos.`,
    );
    console.log("💾 Salvando no banco de dados...");

    let salvos = 0;
    let erros = 0;

    for (const [id, dados] of pedidosMap) {
      try {
        // Prepara o objeto final pro Mongoose
        const novaEncomenda = new Encomenda({
          id_pedido: dados.id_pedido,
          escola: dados.escola,
          data_criacao: dados.data_criacao,
          responsaveis: [dados.responsavel], // Transforma string em array
          telefones: [dados.telefone], // Transforma string em array
          pago: dados.pago,
          comanda: dados.comanda,
          status_pedido: dados.status_pedido,
          itens: dados.itens,
        });

        // Usa upsert: Se já existe o ID, atualiza. Se não, cria.
        await Encomenda.findOneAndUpdate({ id_pedido: id }, novaEncomenda, {
          upsert: true,
          new: true,
        });
        salvos++;
        process.stdout.write(`\r✅ Salvos: ${salvos}`);
      } catch (err) {
        console.error(`\nErro no ID ${id}:`, err.message);
        erros++;
      }
    }

    console.log(
      `\n\n🏁 Importação concluída! Sucesso: ${salvos} | Erros: ${erros}`,
    );
    mongoose.connection.close();
  });
