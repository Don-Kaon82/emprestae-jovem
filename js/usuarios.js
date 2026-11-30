
/* =========================================
   EMPRESTAÊ JOVEM
   Gerenciamento de usuários
========================================= */

// Lista temporária.
// Posteriormente será substituída pelos dados do Supabase.
const usuarios = [];

const usuarioLogado = {
    nome: "Gestão Escolar",
    perfil: "Gestão"
};

document.addEventListener("DOMContentLoaded", () => {

    const elementos = {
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
        feedback: document.getElementById("userFormFeedback")
    };

    // Identificação do usuário logado.
    const identificacoes = {
        userName: usuarioLogado.nome,
        userRole: usuarioLogado.perfil,
        headerUserName: usuarioLogado.nome,
        headerUserRole: usuarioLogado.perfil
    };

    Object.entries(identificacoes).forEach(([id, valor]) => {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = valor;
        }

    });

    // Gera iniciais para o avatar.
    function gerarIniciais(nome) {

        return nome
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte[0].toUpperCase())
            .join("");
    }

    // Atualiza os indicadores.
    function atualizarIndicadores() {

        const ativos = usuarios.filter(
            usuario => usuario.situacao === "Ativo"
        );

        const inativos = usuarios.filter(
            usuario => usuario.situacao === "Inativo"
        );

        const perfis = new Set(
            usuarios.map(usuario => usuario.perfil)
        );

        elementos.total.textContent = usuarios.length;
        elementos.ativos.textContent = ativos.length;
        elementos.inativos.textContent = inativos.length;
        elementos.perfis.textContent = perfis.size;
    }

    // Cria uma linha da tabela.
    function criarLinha(usuario) {

        const linha = document.createElement("tr");

        // Nome e avatar.
        const colunaNome = document.createElement("td");
        const identificacao = document.createElement("div");

        identificacao.className = "user-name-cell";

        const avatar = document.createElement("div");
        avatar.className = "user-avatar";
        avatar.textContent = gerarIniciais(usuario.nome);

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
        colunaData.textContent = usuario.dataCadastro;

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
            abrirDetalhes(usuario);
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
    }

    // Abre os detalhes de um usuário.
    function abrirDetalhes(usuario) {

        const campos = [
            ["Nome completo", usuario.nome],
            ["E-mail", usuario.email],
            ["Perfil de acesso", usuario.perfil],
            ["Data de cadastro", usuario.dataCadastro],
            ["Situação", usuario.situacao]
        ];

        elementos.modalConteudo.replaceChildren();

        campos.forEach(([titulo, valor]) => {

            const item = document.createElement("div");
            item.className = "detail-item";

            const rotulo = document.createElement("span");
            rotulo.textContent = titulo;

            const conteudo = document.createElement("p");
            conteudo.textContent = valor;

            item.append(rotulo, conteudo);
            elementos.modalConteudo.appendChild(item);

        });

        abrirModal(elementos.modal);
    }

    // Controla abertura dos modais.
    function abrirModal(modal) {

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
    }

    function fecharModal(modal) {

        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    }

    // Aplica os filtros.
    function filtrarUsuarios() {

        const termo = elementos.busca.value
            .trim()
            .toLowerCase();

        const perfilSelecionado = elementos.filtroPerfil.value;
        const situacaoSelecionada = elementos.filtroSituacao.value;

        const filtrados = usuarios.filter(usuario => {

            const correspondeBusca =
                usuario.nome.toLowerCase().includes(termo) ||
                usuario.email.toLowerCase().includes(termo);

            const correspondePerfil =
                !perfilSelecionado ||
                usuario.perfil === perfilSelecionado;

            const correspondeSituacao =
                !situacaoSelecionada ||
                usuario.situacao === situacaoSelecionada;

            return correspondeBusca &&
                correspondePerfil &&
                correspondeSituacao;

        });

        renderizarTabela(filtrados);
    }

    // Renderiza a tabela.
    function renderizarTabela(lista) {

        elementos.tabela.replaceChildren();

        lista.forEach(usuario => {
            elementos.tabela.appendChild(criarLinha(usuario));
        });

        const possuiUsuarios = lista.length > 0;

        elementos.vazio.classList.toggle(
            "visible",
            !possuiUsuarios
        );

        elementos.contador.textContent = possuiUsuarios
            ? `${lista.length} usuário(s) encontrado(s)`
            : "Nenhum usuário encontrado";

        elementos.rodape.textContent =
            `${lista.length} usuário(s)`;

        atualizarIndicadores();
    }

    // Abre o formulário demonstrativo.
    elementos.abrirNovo.addEventListener("click", () => {

        elementos.formulario.reset();
        elementos.feedback.textContent = "";

        abrirModal(elementos.novoModal);
    });

    // Fecha o formulário.
    function fecharFormulario() {

        fecharModal(elementos.novoModal);
        elementos.formulario.reset();
        elementos.feedback.textContent = "";
    }

    elementos.fecharNovo.addEventListener("click", fecharFormulario);
    elementos.cancelarNovo.addEventListener("click", fecharFormulario);

    // Impede um cadastro falso antes da integração.
    elementos.formulario.addEventListener("submit", evento => {

        evento.preventDefault();

        elementos.feedback.textContent =
            "A criação de usuários será habilitada após a integração com o Supabase.";

    });

    // Eventos dos filtros.
    elementos.busca.addEventListener("input", filtrarUsuarios);

    elementos.filtroPerfil.addEventListener(
        "change",
        filtrarUsuarios
    );

    elementos.filtroSituacao.addEventListener(
        "change",
        filtrarUsuarios
    );

    // Fechamento do modal de detalhes.
    elementos.fecharModal.addEventListener("click", () => {
        fecharModal(elementos.modal);
    });

    // Fecha ao clicar fora do conteúdo.
    [elementos.modal, elementos.novoModal].forEach(modal => {

        modal.addEventListener("click", evento => {

            if (evento.target === modal) {
                fecharModal(modal);
            }

        });

    });

    // Fecha com a tecla ESC.
    document.addEventListener("keydown", evento => {

        if (evento.key === "Escape") {
            fecharModal(elementos.modal);
            fecharModal(elementos.novoModal);
        }

    });

    // Estado inicial.
    renderizarTabela(usuarios);

});
