
/* =========================================
   EMPRESTAÊ JOVEM
   Dashboard - Sessão e identificação
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    // Elementos que exibem as informações do usuário.
    const identificadores = [
        "userName",
        "userRole",
        "headerUserName",
        "headerUserRole",
        "welcomeName"
    ];

    // Evita exibir informações fixas antes da validação.
    identificadores.forEach((id) => {
        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = "";
        }
    });

    try {

        // Verifica a sessão atual no Supabase.
        const resultado = await Auth.verificarSessao();

        // Sem sessão válida, retorna ao login.
        if (!resultado) {
            window.location.href = "../index.html";
            return;
        }

        const nome = resultado.perfil.nome_completo;
        const primeiroNome = nome.split(" ")[0];

        // Caso o usuário possua mais de um perfil,
        // exibe os perfis encontrados.
        const perfil = resultado.perfil.perfis.join(", ");

        // Atualiza as identificações do Dashboard.
        const identificacoes = {
            userName: nome,
            userRole: perfil,
            headerUserName: nome,
            headerUserRole: perfil,
            welcomeName: primeiroNome
        };

        Object.entries(identificacoes).forEach(([id, valor]) => {

            const elemento = document.getElementById(id);

            if (elemento) {
                elemento.textContent = valor;
            }

        });

    } catch (erro) {

        console.error("Erro ao verificar sessão:", erro);

        // Em caso de falha na validação,
        // não mantém o usuário no Dashboard.
        window.location.href = "../index.html";

    }

});
