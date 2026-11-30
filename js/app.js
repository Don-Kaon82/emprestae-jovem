
/* =========================================
   EMPRESTAÊ JOVEM
   Funções gerais e proteção de páginas
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    // Identifica a página atual.
    const paginaAtual = document.body.dataset.page;

    // Atualiza o ano nos rodapés.
    document.querySelectorAll("[data-current-year]")
        .forEach((elemento) => {
            elemento.textContent = new Date().getFullYear();
        });

    // Login não necessita de proteção de sessão.
    if (paginaAtual === "login") {
        return;
    }

    // Protege as páginas internas.
    try {

        const sessao = await Auth.verificarSessao();

        if (!sessao) {
            window.location.href = "../index.html";
            return;
        }

        // Atualiza informações do usuário na interface.
        const nome = sessao.perfil.nome_completo;
        const perfis = sessao.perfil.perfis.join(", ");

        const identificacoes = {
            userName: nome,
            userRole: perfis,
            headerUserName: nome,
            headerUserRole: perfis
        };

        Object.entries(identificacoes).forEach(([id, valor]) => {

            const elemento = document.getElementById(id);

            if (elemento) {
                elemento.textContent = valor;
            }

        });

    } catch (erro) {

        console.error("Falha na validação da sessão:", erro);

        window.location.href = "../index.html";
        return;

    }

    // Configura o logout.
    const botoesSair = document.querySelectorAll(
        "#logoutButton, .logout-button"
    );

    botoesSair.forEach((botao) => {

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

});
