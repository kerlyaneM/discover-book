const perfilRoutes = require("./routes/perfil");
const express = require('express');
const session = require('express-session');
const app = express();

app.set('view engine', 'ejs');

/* MIDDLEWARES */
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

/* SESSION */
app.use(session({
    secret: 'discoverbook-secret',
    resave: false,
    saveUninitialized: false
}));

/* DEIXA AS INFORMAÇÕES DISPONÍVEIS NAS VIEWS */
app.use((req, res, next) => {
    res.locals.usuario = req.session?.usuario_nome || null;
    res.locals.usuarioFoto = req.session?.usuario_foto || "/img/perfil-padrao.jpg";
    res.locals.usuarioTipo = req.session?.usuario_tipo || null;
    res.locals.usuarioAdmin = req.session?.usuario_admin || false;
    res.locals.paraDataUTC = require('./database/data-utils').paraDataUTC;
    next();
});

/* ROTAS EXTERNAS */
const authRoutes = require('./routes/auth');
const doacaoRoutes = require('./routes/doacao');
const configuracoesRoutes = require('./routes/configuracoes');
const carrinhoRoutes = require('./routes/carrinho');
const adminRoutes = require('./routes/admin');
const repasseRoutes = require('./routes/repasse');
const escolaRoutes = require('./routes/escola');
const solicitacoesRoutes = require('./routes/solicitacoes');
const solicitarRoutes = require('./routes/solicitar');

app.use('/', authRoutes);
app.use('/', doacaoRoutes);
app.use('/', perfilRoutes);
app.use('/', configuracoesRoutes);
app.use('/', carrinhoRoutes);
app.use('/', adminRoutes);
app.use('/', repasseRoutes);
app.use('/', escolaRoutes);
app.use('/', solicitacoesRoutes);
app.use('/', solicitarRoutes);

/* HOME */
app.get("/", (req, res) => {
    res.redirect("/home");
});

/* DÚVIDAS (FAQ) */
app.get("/duvidas", (req, res) => {
    res.render("duvidas", { pagina: "duvidas" });
});

/* SERVER */
app.listen(3000, () => {
    console.log('DiscoverBook rodando em http://localhost:3000');
});