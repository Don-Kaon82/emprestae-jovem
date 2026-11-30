
/* =========================================
   EMPRESTAÊ JOVEM
   Funções gerais, autenticação e permissões
========================================= */

const Permissoes = {

    paginas: {
        "Gestão": [
            "dashboard",
            "equipamentos",
            "emprestimos",
            "defeitos",
            "usuarios",
            "auditoria"
        ],

        "Professor FGB": [
            "dashboard",
            "equipamentos",
            "emprestimos",
            "defeitos"
        ],

        "Professor Técnico": [
            "dashboard",
            "equipamentos",
            "emprestimos",
            "defeitos"
        ],

        "PAEET": [
            "dashboard",
            "equipamentos",
            "emprestimos",
            "defeitos"
        ]
    },

    podeAcessar(perfis, pagina) {
        return Array.isArray(perfis) &&
            perfis.some((perfil) =>
                (this.paginas[perfil] || []).includes(pagina)
            );
    }

};


/* =========================================
   INICIALIZAÇÃO DA APLICAÇÃO
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    const corpo = document.body;
    const paginaAtual = corpo.dataset.page;

    // Atualiza o ano do rodapé.
    document.querySelectorAll("[data-current-year]")
        .forEach((elemento) => {
            elemento.textContent = new Date().getFullYear();
        });

    // Página de login não precisa dessa verificação.
    if (paginaAtual === "login") {
        return;
    }

    // Mantém a página oculta até concluir a autorização.
    corpo.classList.remove("app-autorizada");

    /* =====================================
       VERIFICAÇÃO DA SESSÃO
    ===================================== */

    let sessao;

    try {

        sessao = await Auth.verificarSessao();

        if (!sessao || !sessao.perfil) {
            window.location.replace("../index.html");
            return;
        }

    } catch (erro) {

        console.error("Erro ao verificar sessão:", erro);
        window.location.replace("../index.html");
        return;

    }

    const perfilUsuario = sessao.perfil;

    const nome = perfilUsuario.nome_completo || "Usuário";
    const perfis = Array.isArray(perfilUsuario.perfis)
        ? perfilUsuario.perfis
        : [];

    // Sem perfil válido, não libera a aplicação.
    if (perfis.length === 0) {
        window.location.replace("../index.html");
        return;
    }

    /* =====================================
       CONTROLE DE ACESSO À PÁGINA
    ===================================== */

    if (!Permissoes.podeAcessar(perfis, paginaAtual)) {

        // Não exibe alerta: redireciona sem mostrar o conteúdo.
        window.location.replace("dashboard.html");
        return;

    }

    /* =====================================
       IDENTIFICAÇÃO DO USUÁRIO
    ===================================== */

    const identificacoes = {
        userName: nome,
        userRole: perfis.join(", "),
        headerUserName: nome,
        headerUserRole: perfis.join(", ")
    };

    Object.entries(identificacoes).forEach(([id, valor]) => {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = valor;
        }

    });

    /* =====================================
       CONTROLE DOS MENUS
    ===================================== */

    document.querySelectorAll("[data-menu-role]")
        .forEach((grupo) => {

            const perfilNecessario = grupo.dataset.menuRole;
            const permitido = perfis.includes(perfilNecessario);

            grupo.style.display = permitido ? "" : "none";

        });

    /* =====================================
       ITEM ATIVO DA NAVEGAÇÃO
    ===================================== */

    document.querySelectorAll("[data-menu-page]")
        .forEach((link) => {

            link.classList.toggle(
                "active",
                link.dataset.menuPage === paginaAtual
            );

        });

    /* =====================================
       LOGOUT
    ===================================== */

    document.querySelectorAll("#logoutButton, .logout-button")
        .forEach((botao) => {

            botao.addEventListener("click", async () => {

                botao.disabled = true;

                try {

                    await Auth.logout();

                } catch (erro) {

                    console.error("Erro ao sair:", erro);

                    botao.disabled = false;

                    alert("Não foi possível encerrar a sessão.");

                }

            });

        });

    /* =====================================
       LIBERA A PÁGINA AUTORIZADA
    ===================================== */

    corpo.classList.add("app-autorizada");

});
