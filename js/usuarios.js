
/* =========================================
   EMPRESTAÊ JOVEM
   Gerenciamento de usuários
   Integração com Supabase e Edge Function
========================================= */

const Usuarios = {

    dados: [],
    usuarioLogado: null,
    carregando: false,

    elementos: {},

    perfisDisponiveis: [
        "Gestão",
        "Professor FGB",
        "Professor Técnico",
        "PAEET",
        "Suporte Técnico"
    ],

    // =====================================
    // INICIALIZAÇÃO
    // =====================================

    async iniciar() {

        this.mapearElementos();
        this.configurarEventos();
        this.adicionarPerfisHTML();

        try {

            await this.carregarUsuarioLogado();
            await this.carregarUsuarios();

        } catch (erro) {

            console.error("Erro ao iniciar usuários:", erro);

            this.mostrarErro(
                erro.message || "Não foi possível iniciar a página."
            );
        }
    },

    // =====================================
    // MAPEAMENTO DOS ELEMENTOS
    // =====================================

    mapearElementos() {

        this.elementos = {

            total: document.getElementById("totalUsers"),
            ativos: document.getElementById("activeUsers"),
            inativos: document.getElementById("inactiveUsers"),
            perfis: document.getElementById("registeredProfiles"),

            tabela: document.getElementById("userTableBody"),
            busca: document.getElementById("userSearch"),
            filtroPerfil: document.getElementById("profileFilter"),
            filtroSituacao: document.getElementById("userStatusFilter"),

            contador: document.getElementById("userCount"),
            rodape: document.getElementById("tableFooterText"),
            vazio: document.getElementById("usersEmpty"),

            modal: document.getElementById("userModal"),
            modalConteudo: document.getElementById("userModalContent"),
            fecharModal: document.getElementById("closeUserModal"),

            novoModal: document.getElementById("newUserModal"),
            abrirNovo: document.getElementById("newUserButton"),
            fecharNovo: document.getElementById("closeNewUserModal"),
            cancelarNovo: document.getElementById("cancelNewUser"),

            formulario: document.getElementById("newUserForm"),
            nome: document.getElementById("newUserName"),
            email: document.getElementById("newUserEmail"),
            perfil: document.getElementById("newUserProfile"),

            senha: document.getElementById("newUserPassword"),
            confirmarSenha: document.getElementById("confirmUserPassword"),

            feedback: document.getElementById("userFormFeedback")
        };
    },

    // =====================================
    // PERFIL DO USUÁRIO LOGADO
    // =====================================

    async carregarUsuarioLogado() {

        const { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            throw new Error("Não foi possível identificar sua sessão.");
        }

        const perfil = await Auth.buscarPerfil(data.user.id);

        if (!perfil) {
            throw new Error("Não foi possível carregar seu perfil.");
        }

        const perfis = Array.isArray(perfil.perfis)
            ? perfil.perfis
            : [];

        if (!perfis.includes("Gestão")) {
            throw new Error(
                "Você não possui permissão para acessar o gerenciamento de usuários."
            );
        }

        this.usuarioLogado = {
            id: data.user.id,
            nome: perfil.nome_completo || "Usuário",
            perfil: perfis.join(", ")
        };

        this.atualizarIdentificacao();
    },

    atualizarIdentificacao() {

        const identificacoes = {
            userName: this.usuarioLogado.nome,
            userRole: this.usuarioLogado.perfil,
            headerUserName: this.usuarioLogado.nome,
            headerUserRole: this.usuarioLogado.perfil
        };

        Object.entries(identificacoes).forEach(([id, valor]) => {

            const elemento = document.getElementById(id);

            if (elemento) {
                elemento.textContent = valor;
            }
        });
    },

    // =====================================
    // CONFIGURAÇÃO DOS PERFIS
    // =====================================

    adicionarPerfisHTML() {

        const selects = [
            this.elementos.filtroPerfil,
            this.elementos.perfil
        ];

        selects.forEach(select => {

            if (!select) return;

            this.perfisDisponiveis.forEach(nome => {

                const existe = Array.from(select.options).some(
                    opcao => opcao.value === nome
                );

                if (!existe) {

                    const opcao = document.createElement("option");

                    opcao.value = nome;
                    opcao.textContent = nome;

                    select.appendChild(opcao);
                }
            });
        });
    },

    // =====================================
    // COMUNICAÇÃO COM A EDGE FUNCTION
    // =====================================

    async chamarFuncao(dados) {

        const { data, error } = await supabaseClient.functions.invoke(
            "criar-usuario",
            {
                body: dados
            }
        );

        if (error) {

            console.error("Erro na Edge Function:", error);

            let mensagem = error.message ||
                "Falha na comunicação com o servidor.";

            if (
                error.context &&
                typeof error.context.json === "function"
            ) {

                try {

                    const resposta = await error.context.json();

                    if (resposta.erro) {
                        mensagem = resposta.erro;
                    }

                } catch {
                    // Mantém a mensagem original.
                }
            }

            throw new Error(mensagem);
        }

        if (data?.erro) {
            throw new Error(data.erro);
        }

        if (!data?.sucesso) {
            throw new Error("O servidor não confirmou a operação.");
        }

        return data;
    },

    // =====================================
    // CARREGAMENTO DOS USUÁRIOS
    // =====================================

    async carregarUsuarios() {

        if (this.carregando) return;

        this.carregando = true;

        this.elementos.contador.textContent = "Carregando usuários...";
        this.elementos.tabela.replaceChildren();

        try {

            const resposta = await this.chamarFuncao({
                acao: "listar"
            });

            this.dados = (resposta.usuarios || []).map(usuario => {

                const perfisRecebidos = Array.isArray(usuario.perfil)
                    ? usuario.perfil
                    : String(usuario.perfil || "Sem perfil").split(",");

                const perfis = perfisRecebidos
                    .map(perfil => String(perfil).trim())
                    .filter(Boolean);

                return {
                    ...usuario,

                    nome: usuario.nome || "Nome não informado",

                    email: usuario.email || "E-mail não disponível",

                    perfis,

                    perfil: perfis.join(", ") || "Sem perfil",

                    situacao: usuario.situacao === "Ativo"
                        ? "Ativo"
                        : "Inativo"
                };
            });

            this.renderizarTabela();
            this.atualizarIndicadores();

        } finally {

            this.carregando = false;
        }
    },

    // =====================================
    // INDICADORES
    // =====================================

    atualizarIndicadores() {

        const ativos = this.dados.filter(
            usuario => usuario.situacao === "Ativo"
        );

        const inativos = this.dados.filter(
            usuario => usuario.situacao === "Inativo"
        );

        const perfisUnicos = new Set();

        this.dados.forEach(usuario => {

            usuario.perfis.forEach(perfil => {
                perfisUnicos.add(perfil);
            });
        });

        this.elementos.total.textContent = this.dados.length;
        this.elementos.ativos.textContent = ativos.length;
        this.elementos.inativos.textContent = inativos.length;
        this.elementos.perfis.textContent = perfisUnicos.size;
    },

    // =====================================
    // INICIAIS DO AVATAR
    // =====================================

    gerarIniciais(nome) {

        return String(nome || "U")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join("");
    },

    // =====================================
    // FORMATAÇÃO DE DATA
    // =====================================

    formatarData(data) {

        if (!data) return "Não informada";

        const dataConvertida = new Date(data);

        if (Number.isNaN(dataConvertida.getTime())) {
            return "Não informada";
        }

        return dataConvertida.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    },

    // =====================================
    // CRIAÇÃO DAS LINHAS DA TABELA
    // =====================================

    criarLinha(usuario) {

        const linha = document.createElement("tr");

        // Nome e avatar.
        const colunaNome = document.createElement("td");
        const identificacao = document.createElement("div");

        identificacao.className = "user-name-cell";

        const avatar = document.createElement("div");

        avatar.className = "user-avatar";
        avatar.textContent = this.gerarIniciais(usuario.nome);

        const nome = document.createElement("strong");
        nome.textContent = usuario.nome;

        identificacao.append(avatar, nome);
        colunaNome.appendChild(identificacao);

        // E-mail.
        const colunaEmail = document.createElement("td");
        colunaEmail.textContent = usuario.email;

        // Perfil.
        const colunaPerfil = document.createElement("td");
        const perfil = document.createElement("span");

        perfil.className = "profile-tag";
        perfil.textContent = usuario.perfil;

        colunaPerfil.appendChild(perfil);

        // Data de cadastro.
        const colunaData = document.createElement("td");

        colunaData.textContent = this.formatarData(
            usuario.dataCadastro
        );

        // Situação.
        const colunaSituacao = document.createElement("td");
        const situacao = document.createElement("span");

        situacao.className = usuario.situacao === "Ativo"
            ? "user-status active"
            : "user-status inactive";

        situacao.textContent = usuario.situacao;

        colunaSituacao.appendChild(situacao);

        // Ação.
        const colunaAcao = document.createElement("td");
        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = "view-user-button";
        botao.textContent = "Detalhes";

        botao.addEventListener("click", () => {
            this.abrirDetalhes(usuario);
        });

        colunaAcao.appendChild(botao);

        linha.append(
            colunaNome,
            colunaEmail,
            colunaPerfil,
            colunaData,
            colunaSituacao,
            colunaAcao
        );

        return linha;
    },

    // =====================================
    // FILTROS
    // =====================================

    filtrarUsuarios() {

        const termo = this.elementos.busca.value
            .trim()
            .toLowerCase();

        const perfilSelecionado = this.elementos.filtroPerfil.value;
        const situacaoSelecionada = this.elementos.filtroSituacao.value;

        const filtrados = this.dados.filter(usuario => {

            const correspondeBusca =
                usuario.nome.toLowerCase().includes(termo) ||
                usuario.email.toLowerCase().includes(termo);

            const correspondePerfil =
                !perfilSelecionado ||
                usuario.perfis.includes(perfilSelecionado);

            const correspondeSituacao =
                !situacaoSelecionada ||
                usuario.situacao === situacaoSelecionada;

            return correspondeBusca &&
                correspondePerfil &&
                correspondeSituacao;
        });

        this.renderizarTabela(filtrados);
    },

    // =====================================
    // RENDERIZAÇÃO DA TABELA
    // =====================================

    renderizarTabela(lista = this.dados) {

        this.elementos.tabela.replaceChildren();

        lista.forEach(usuario => {

            this.elementos.tabela.appendChild(
                this.criarLinha(usuario)
            );
        });

        const possuiUsuarios = lista.length > 0;

        this.elementos.vazio.classList.toggle(
            "visible",
            !possuiUsuarios
        );

        this.elementos.contador.textContent = possuiUsuarios
            ? `${lista.length} usuário(s) encontrado(s)`
            : "Nenhum usuário encontrado";

        this.elementos.rodape.textContent =
            `${lista.length} usuário(s) exibido(s)`;
    },

    // =====================================
    // CONSTRUÇÃO DOS DETALHES
    // =====================================

    adicionarCamposDetalhes(usuario) {

        const campos = [
            ["Nome completo", usuario.nome],
            ["E-mail", usuario.email],
            ["Perfil de acesso", usuario.perfil],
            ["Data de cadastro", this.formatarData(usuario.dataCadastro)],
            ["Situação", usuario.situacao]
        ];

        campos.forEach(([titulo, valor]) => {

            const item = document.createElement("div");
            item.className = "detail-item";

            const rotulo = document.createElement("span");
            rotulo.textContent = titulo;

            const conteudo = document.createElement("p");
            conteudo.textContent = valor;

            item.append(rotulo, conteudo);

            this.elementos.modalConteudo.appendChild(item);
        });
    },

    // =====================================
    // DETALHES DO USUÁRIO
    // =====================================

    abrirDetalhes(usuario, mensagem = "", erro = false) {

        this.elementos.modalConteudo.replaceChildren();

        this.adicionarCamposDetalhes(usuario);

        // Mensagem de retorno.
        if (mensagem) {

            const feedback = document.createElement("p");

            feedback.className = "form-feedback";
            feedback.textContent = mensagem;

            feedback.style.color = erro
                ? "#D92D20"
                : "#16834A";

            this.elementos.modalConteudo.appendChild(feedback);
        }

        // Área de gerenciamento.
        const areaAcao = document.createElement("div");
        areaAcao.className = "detail-item";

        const rotuloAcao = document.createElement("span");
        rotuloAcao.textContent = "Gerenciamento da conta";

        const botaoStatus = document.createElement("button");

        botaoStatus.type = "button";
        botaoStatus.className = "view-user-button";

        botaoStatus.textContent = usuario.situacao === "Ativo"
            ? "Desativar usuário"
            : "Ativar usuário";

        const ehProprioUsuario =
            usuario.id_usuario === this.usuarioLogado.id;

        if (ehProprioUsuario && usuario.situacao === "Ativo") {

            botaoStatus.disabled = true;

            botaoStatus.title =
                "Você não pode desativar sua própria conta.";

        } else {

            botaoStatus.addEventListener("click", () => {
                this.mostrarConfirmacaoSituacao(usuario);
            });
        }

        areaAcao.append(rotuloAcao, botaoStatus);

        this.elementos.modalConteudo.appendChild(areaAcao);

        this.abrirModal(this.elementos.modal);
    },

    // =====================================
    // CONFIRMAÇÃO DE ATIVAÇÃO OU DESATIVAÇÃO
    // =====================================

    mostrarConfirmacaoSituacao(usuario) {

        const novoStatus = usuario.situacao !== "Ativo";

        // Limpa o conteúdo anterior para evitar duplicações.
        this.elementos.modalConteudo.replaceChildren();

        this.adicionarCamposDetalhes(usuario);

        const areaConfirmacao = document.createElement("div");
        areaConfirmacao.className = "detail-item";

        const mensagem = document.createElement("p");

        mensagem.textContent = novoStatus
            ? `Tem certeza de que deseja ativar a conta de ${usuario.nome}?`
            : `Tem certeza de que deseja desativar a conta de ${usuario.nome}?`;

        const acoes = document.createElement("div");
        acoes.className = "form-actions";

        // Cancelar.
        const botaoCancelar = document.createElement("button");

        botaoCancelar.type = "button";
        botaoCancelar.className = "secondary-button";
        botaoCancelar.textContent = "Cancelar";

        botaoCancelar.addEventListener("click", () => {
            this.abrirDetalhes(usuario);
        });

        // Confirmar.
        const botaoConfirmar = document.createElement("button");

        botaoConfirmar.type = "button";
        botaoConfirmar.className = "view-user-button";

        botaoConfirmar.textContent = novoStatus
            ? "Confirmar ativação"
            : "Confirmar desativação";

        botaoConfirmar.addEventListener("click", () => {
            this.alterarSituacao(
                usuario,
                novoStatus,
                botaoConfirmar
            );
        });

        acoes.append(
            botaoCancelar,
            botaoConfirmar
        );

        areaConfirmacao.append(
            mensagem,
            acoes
        );

        this.elementos.modalConteudo.appendChild(areaConfirmacao);
    },

    // =====================================
    // ALTERAÇÃO DA SITUAÇÃO
    // =====================================

    async alterarSituacao(usuario, novoStatus, botao) {

        try {

            botao.disabled = true;
            botao.textContent = "Atualizando...";

            await this.chamarFuncao({
                acao: "alterar_status",
                id_usuario: usuario.id_usuario,
                ativo: novoStatus
            });

            await this.carregarUsuarios();

            const usuarioAtualizado = this.dados.find(
                item => item.id_usuario === usuario.id_usuario
            );

            if (usuarioAtualizado) {

                this.abrirDetalhes(
                    usuarioAtualizado,
                    novoStatus
                        ? "Conta ativada com sucesso!"
                        : "Conta desativada com sucesso."
                );

            } else {

                this.fecharModal(this.elementos.modal);
            }

        } catch (erro) {

            console.error("Erro ao alterar situação:", erro);

            this.abrirDetalhes(
                usuario,
                erro.message || "Não foi possível atualizar a conta.",
                true
            );
        }
    },

    // =====================================
    // VALIDAÇÃO DO E-MAIL
    // =====================================

    validarEmail(email) {

        const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        if (!formatoEmail.test(email) || email.includes("..")) {

            throw new Error(
                "Informe um endereço de e-mail válido."
            );
        }
    },

    // =====================================
    // VALIDAÇÃO DA SENHA
    // =====================================

    validarSenha(senha, confirmarSenha) {

        if (!senha.trim() || !confirmarSenha.trim()) {

            throw new Error(
                "Preencha os dois campos de senha."
            );
        }

        if (senha.length < 6) {

            throw new Error(
                "A senha deve possuir pelo menos 6 caracteres."
            );
        }

        if (senha.length > 72) {

            throw new Error(
                "A senha deve possuir no máximo 72 caracteres."
            );
        }

        if (senha !== confirmarSenha) {

            throw new Error(
                "As senhas informadas não coincidem."
            );
        }
    },

    // =====================================
    // VALIDAÇÃO DO CADASTRO
    // =====================================

    validarCadastro(nome, email, perfil, senha, confirmarSenha) {

        // Verifica os campos obrigatórios.
        if (!nome || !email || !perfil) {

            throw new Error(
                "Preencha todos os campos do formulário."
            );
        }

        // Valida o nome.
        if (nome.length < 3 || nome.length > 150) {

            throw new Error(
                "O nome deve possuir entre 3 e 150 caracteres."
            );
        }

        // Valida o e-mail.
        this.validarEmail(email);

        // Verifica se o perfil é permitido.
        if (!this.perfisDisponiveis.includes(perfil)) {

            throw new Error(
                "Selecione um perfil de acesso válido."
            );
        }

        // Valida as senhas.
        this.validarSenha(senha, confirmarSenha);
    },

    // =====================================
    // CADASTRO DE USUÁRIO
    // =====================================

    async cadastrarUsuario(evento) {

        evento.preventDefault();

        const nome = this.elementos.nome.value.trim();

        const email = this.elementos.email.value
            .trim()
            .toLowerCase();

        const perfil = this.elementos.perfil.value;

        const senha = this.elementos.senha.value;
        const confirmarSenha = this.elementos.confirmarSenha.value;

        // Executa todas as validações antes de enviar.
        try {

            this.validarCadastro(
                nome,
                email,
                perfil,
                senha,
                confirmarSenha
            );

        } catch (erro) {

            this.mostrarFeedback(erro.message, true);
            return;
        }

        const botao = this.elementos.formulario.querySelector(
            'button[type="submit"]'
        );

        try {

            botao.disabled = true;
            botao.textContent = "Cadastrando...";

            this.mostrarFeedback(
                "Criando a conta e vinculando o perfil..."
            );

            // A Edge Function recebe exatamente estes campos.
            await this.chamarFuncao({
                acao: "criar",
                nome_completo: nome,
                email: email,
                senha: senha,
                perfil: perfil
            });

            this.mostrarFeedback(
                "Usuário cadastrado com sucesso!"
            );

            // Limpa os dados do formulário.
            this.elementos.formulario.reset();

            // Atualiza a listagem.
            await this.carregarUsuarios();

            // Fecha o modal após a confirmação.
            setTimeout(() => {
                this.fecharFormulario();
            }, 1200);

        } catch (erro) {

            console.error("Erro ao cadastrar usuário:", erro);

            this.mostrarFeedback(
                erro.message || "Não foi possível cadastrar o usuário.",
                true
            );

        } finally {

            botao.disabled = false;
            botao.textContent = "Cadastrar usuário";
        }
    },

    // =====================================
    // MENSAGENS DO FORMULÁRIO
    // =====================================

    mostrarFeedback(mensagem, erro = false) {

        this.elementos.feedback.textContent = mensagem;

        this.elementos.feedback.style.color = erro
            ? "#D92D20"
            : "var(--color-text-secondary)";
    },

    // =====================================
    // TRATAMENTO DE ERROS DA PÁGINA
    // =====================================

    mostrarErro(mensagem) {

        this.elementos.tabela.replaceChildren();

        this.elementos.contador.textContent =
            "Não foi possível carregar os usuários.";

        this.elementos.rodape.textContent = mensagem;

        this.elementos.vazio.classList.add("visible");

        const texto = this.elementos.vazio.querySelector("p");

        if (texto) {
            texto.textContent = mensagem;
        }
    },

    // =====================================
    // CONTROLE DOS MODAIS
    // =====================================

    abrirModal(modal) {

        if (!modal) return;

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
    },

    fecharModal(modal) {

        if (!modal) return;

        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    },

    abrirFormulario() {

        this.elementos.formulario.reset();

        this.mostrarFeedback("");

        this.abrirModal(this.elementos.novoModal);
    },

    fecharFormulario() {

        this.fecharModal(this.elementos.novoModal);

        this.elementos.formulario.reset();

        this.mostrarFeedback("");
    },

    // =====================================
    // EVENTOS
    // =====================================

    configurarEventos() {

        this.elementos.abrirNovo.addEventListener("click", () => {
            this.abrirFormulario();
        });

        this.elementos.fecharNovo.addEventListener("click", () => {
            this.fecharFormulario();
        });

        this.elementos.cancelarNovo.addEventListener("click", () => {
            this.fecharFormulario();
        });

        this.elementos.formulario.addEventListener("submit", evento => {
            this.cadastrarUsuario(evento);
        });

        this.elementos.busca.addEventListener("input", () => {
            this.filtrarUsuarios();
        });

        this.elementos.filtroPerfil.addEventListener("change", () => {
            this.filtrarUsuarios();
        });

        this.elementos.filtroSituacao.addEventListener("change", () => {
            this.filtrarUsuarios();
        });

        this.elementos.fecharModal.addEventListener("click", () => {
            this.fecharModal(this.elementos.modal);
        });

        [
            this.elementos.modal,
            this.elementos.novoModal
        ].forEach(modal => {

            modal.addEventListener("click", evento => {

                if (evento.target === modal) {
                    this.fecharModal(modal);
                }
            });
        });

        document.addEventListener("keydown", evento => {

            if (evento.key === "Escape") {

                this.fecharModal(this.elementos.modal);
                this.fecharFormulario();
            }
        });
    }
};

// =========================================
// INICIALIZAÇÃO DA PÁGINA
// =========================================

document.addEventListener("DOMContentLoaded", () => {
    Usuarios.iniciar();
});
