const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

// Servir arquivos estáticos do frontend
app.use(express.static(path.join(__dirname, '../frontend')));

mongoose.connect('mongodb://127.0.0.1:27017/gry_confeccoes')
    .then(() => console.log('Conectado ao MongoDB!'))
    .catch(err => console.error('Erro ao conectar:', err));

// NOVO SCHEMA ATUALIZADO
const EncomendaSchema = new mongoose.Schema({
    id_pedido: { type: String, required: true, unique: true }, // ID manual ou gerado
    escola: String,
    data_criacao: { type: Date, default: Date.now },
    responsaveis: [String], // Lista de nomes
    telefones: [String],    // Lista de números formatados
    
    pago: Boolean,
    comanda: String, // Só existe se pago = true
    
    datas_contato: [Date], // Histórico de quando ligaram para o cliente
    status_pedido: { type: String, enum: ['Pendente', 'Entregue', 'Cancelado'], default: 'Pendente' },
    
    itens: [{
        peca: String,
        genero: String,
        tamanho: String,
        quantidade: Number,
        status_producao: { type: String, enum: ['Aguardando', 'Pronta'], default: 'Aguardando' },
        observacoes: String // Ajustes, barra, etc.
    }]
});

const Encomenda = mongoose.model('Encomenda', EncomendaSchema);

app.post('/api/vendas', async (req, res) => {
    try {
        const novaEncomenda = new Encomenda(req.body);
        await novaEncomenda.save();
        res.status(201).json({ message: 'Venda salva com sucesso!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao salvar venda: ' + error.message });
    }
});

// Rota para LER (GET) - Ordenada por data de criação (Decrescente)
app.get('/api/vendas', async (req, res) => {
    try {
        // .sort({ data_criacao: -1 }) faz as mais novas aparecerem primeiro
        const vendas = await Encomenda.find().sort({ data_criacao: -1 });
        res.json(vendas);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar vendas' });
    }
});
// 5. Rota para PEGAR UMA ÚNICA venda pelo ID (Para edição)
app.get('/api/vendas/:id', async (req, res) => {
    try {
        const venda = await Encomenda.findById(req.params.id);
        if (!venda) return res.status(404).json({ error: 'Venda não encontrada' });
        res.json(venda);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 6. Rota para ATUALIZAR (PUT)
app.put('/api/vendas/:id', async (req, res) => {
    try {
        // new: true retorna o objeto atualizado, não o antigo
        const vendaAtualizada = await Encomenda.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(vendaAtualizada);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao atualizar: ' + error.message });
    }
});

// 7. Rota para DELETAR (DELETE)
app.delete('/api/vendas/:id', async (req, res) => {
    try {
        await Encomenda.findByIdAndDelete(req.params.id);
        res.json({ message: 'Venda deletada com sucesso!' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao deletar: ' + error.message });
    }
});
app.listen(3000, () => console.log('Servidor rodando na porta 3000'));