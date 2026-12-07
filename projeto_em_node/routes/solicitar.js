const express = require("express");
const router = express.Router();
const db = require("../database/db");

// "Não achou o livro que precisa? Peça aqui": a escola pede um livro que
// não está no acervo. Só contas de Instituição (mesma regra do carrinho e
// do repasse). Cada pedido vira uma linha em "solicitacoes", igual aos
// pedidos do carrinho: aparece em /minhas-solicitacoes (para a escola) e
// em /admin/pedidos (para a equipe), com o mesmo ciclo de status.
function autenticadoEscola(req, res, next) {
    if (req.session && req.session.usuario_id && req.session.usuario_tipo === "escola") {
        return next();
    }
    res.redirect("/login");
}

// ===================== FORMULÁRIO =====================
router.get("/solicitar", autenticadoEscola, (req, res) => {

    // Pré-preenche escola e cidade com o que a conta já tem cadastrado
    db.get("SELECT nome, username, cidade FROM usuarios WHERE id = ?", [req.session.usuario_id], (err, conta) => {

        if (err) console.log(err);

        res.render("solicitar", {
            pagina: "solicitar",
            erro: req.query.erro || null,
            sucesso: req.query.sucesso || null,
            escolaNome: (conta && (conta.username || conta.nome)) || req.session.usuario_nome || "",
            cidade: (conta && conta.cidade) || "",
            livroSugerido: String(req.query.livro || "").trim().slice(0, 200)
        });
    });
});

// ===================== ENVIAR PEDIDO =====================
router.post("/solicitar", autenticadoEscola, (req, res) => {

    const texto = (v) => (typeof v === "string" ? v.trim() : "");

    const escola = texto(req.body.escola);
    const responsavel = texto(req.body.responsavel);
    const cidade = texto(req.body.cidade);
    const telefone = texto(req.body.telefone);
    const livro = texto(req.body.livro);
    const obs = texto(req.body.obs);

    const textoQtd = texto(req.body.quantidade);
    const quantidade = /^\d+$/.test(textoQtd) ? parseInt(textoQtd, 10) : NaN;

    if (!escola || !responsavel || !cidade || !telefone || !livro ||
        livro.length > 200 || obs.length > 500 ||
        !Number.isInteger(quantidade) || quantidade < 1 || quantidade > 999) {
        return res.redirect("/solicitar?erro=dados");
    }

    db.run(
        `INSERT INTO solicitacoes
            (usuario_id, escola, responsavel, cidade, telefone, livro, quantidade, obs, status, data_atualizacao)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'recebida', CURRENT_TIMESTAMP)`,
        [req.session.usuario_id, escola, responsavel, cidade, telefone, livro, quantidade, obs || null],
        (err) => {
            if (err) {
                console.log(err);
                return res.redirect("/solicitar?erro=sistema");
            }
            res.redirect("/solicitar?sucesso=1");
        }
    );
});

module.exports = router;
