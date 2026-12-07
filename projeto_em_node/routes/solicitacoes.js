const express = require("express");
const router = express.Router();
const db = require("../database/db");
const { paraDataUTC } = require("../database/data-utils");
const { statusInfo, podeCancelar } = require("../database/status-utils");

const FUSO = "America/Sao_Paulo";

// Filtros da tela, na linguagem da escola. "Aprovadas" = a equipe já confirmou o pedido
// (Confirmada, Pronta ou Entregue); o status exato continua aparecendo em cada item.
const GRUPOS = {
    recebidas: ["recebida"],
    aprovadas: ["confirmada", "pronta", "entregue"],
    canceladas: ["cancelada"]
};

const PASSOS = [
    { chave: "recebida", label: "Recebida" },
    { chave: "confirmada", label: "Confirmada" },
    { chave: "pronta", label: "Pronta" },
    { chave: "entregue", label: "Entregue" }
];

const fmtData = (d) => {
    const data = paraDataUTC(d);
    return data ? data.toLocaleDateString("pt-BR", { timeZone: FUSO }) : "—";
};

const mesAno = (d) => {
    const data = paraDataUTC(d);
    if (!data) return "Sem data";
    const t = data.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: FUSO });
    return t.charAt(0).toUpperCase() + t.slice(1);
};

// ===================== MINHAS SOLICITAÇÕES (histórico completo da escola) =====================
router.get("/minhas-solicitacoes", (req, res) => {
    if (!req.session || !req.session.usuario_id) return res.redirect("/login");
    if (req.session.usuario_tipo !== "escola") return res.redirect("/perfil");

    const filtro = GRUPOS[req.query.status] ? req.query.status : "todas";
    const ordem = req.query.ordem === "antigos" ? "antigos" : "recentes";
    const q = String(req.query.q || "").trim().slice(0, 80);

    db.get(
        "SELECT id, nome, username, avatar, data_criacao FROM usuarios WHERE id = ?",
        [req.session.usuario_id],
        (err, escola) => {
            if (err || !escola) return res.redirect("/home");

            db.all(
                "SELECT * FROM solicitacoes WHERE usuario_id = ? ORDER BY data_envio DESC, id DESC",
                [escola.id],
                (err2, linhas) => {
                    if (err2) {
                        console.log(err2);
                        return res.status(500).send("Erro ao carregar suas solicitações.");
                    }

                    const todos = (linhas || []).map((item) => {
                        const status = item.status || "recebida";
                        const idx = PASSOS.findIndex((p) => p.chave === status);
                        return {
                            ...item,
                            status,
                            statusInfo: statusInfo(status),
                            cancelavel: podeCancelar(status),
                            dataEnvioFmt: fmtData(item.data_envio),
                            dataAtualizacaoFmt: item.data_atualizacao ? fmtData(item.data_atualizacao) : null,
                            atualizado: Boolean(item.data_atualizacao) && fmtData(item.data_atualizacao) !== fmtData(item.data_envio),
                            passos: status === "cancelada"
                                ? []
                                : PASSOS.map((p, i) => ({ label: p.label, feito: i <= idx, atual: i === idx }))
                        };
                    });

                    const contar = (lista) => lista.length;
                    const contagem = {
                        todas: contar(todos),
                        recebidas: contar(todos.filter((i) => GRUPOS.recebidas.includes(i.status))),
                        aprovadas: contar(todos.filter((i) => GRUPOS.aprovadas.includes(i.status))),
                        canceladas: contar(todos.filter((i) => GRUPOS.canceladas.includes(i.status)))
                    };
                    const emAndamento = todos.filter((i) => ["recebida", "confirmada", "pronta"].includes(i.status)).length;
                    const entregues = todos
                        .filter((i) => i.status === "entregue")
                        .reduce((soma, i) => soma + (i.quantidade || 0), 0);

                    let visiveis = todos;
                    if (filtro !== "todas") visiveis = visiveis.filter((i) => GRUPOS[filtro].includes(i.status));
                    if (q) visiveis = visiveis.filter((i) => String(i.livro || "").toLowerCase().includes(q.toLowerCase()));
                    if (ordem === "antigos") visiveis = visiveis.slice().reverse();

                    // Agrupa por mês, mantendo a ordem escolhida
                    const meses = [];
                    visiveis.forEach((item) => {
                        const titulo = mesAno(item.data_envio);
                        let grupo = meses[meses.length - 1];
                        if (!grupo || grupo.titulo !== titulo) {
                            grupo = { titulo, itens: [] };
                            meses.push(grupo);
                        }
                        grupo.itens.push(item);
                    });

                    res.render("minhas-solicitacoes", {
                        pagina: "solicitacoes",
                        escola,
                        nomeExibido: escola.username || escola.nome,
                        fotoEscola: escola.avatar ? "/img/avatars/" + escola.avatar : "/img/perfil-padrao.jpg",
                        meses,
                        filtro,
                        ordem,
                        q,
                        contagem,
                        totalPedidos: todos.length,
                        emAndamento,
                        entregues,
                        sucesso: req.query.sucesso || null,
                        erro: req.query.erro || null
                    });
                }
            );
        }
    );
});

module.exports = router;
