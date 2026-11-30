
/* =========================================
   EMPRESTAÊ JOVEM
   Página de Empréstimos
========================================= */

// Dados temporários do usuário.
// A integração com o Supabase será feita depois.

const usuario = {
    nome: "Gestão Escolar",
    perfil: "Gestão"
};

document.addEventListener("DOMContentLoaded", () => {

    // Atualiza as identificações do usuário.
    const primeiroNome = usuario.nome.split(" ")[0];

    const identificacoes = {
        userName: usuario.nome,
        userRole: usuario.perfil,
        headerUserName: usuario.nome,
        headerUserRole: usuario.perfil
    };

    Object.entries(identificacoes).forEach(([id, valor]) => {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = valor;
        }

    });

    // Inicializa os indicadores vazios.
    atualizarIndicadores([]);

});

/* =========================================
   INDICADORES
========================================= */

function atualizarIndicadores(emprestimos) {

    const total = emprestimos.length;

    const ativos = emprestimos.filter(
        emprestimo => emprestimo.status === "Em andamento"
    ).length;

    const devolvidos = emprestimos.filter(
        emprestimo => emprestimo.status === "Devolvido"
    ).length;

    document.getElementById("totalLoans").textContent = total;
    document.getElementById("activeLoans").textContent = ativos;
    document.getElementById("returnedLoans").textContent = devolvidos;

    document.getElementById("loanCount").textContent =
        `${total} ${total === 1 ? "registro" : "registros"}`;

    document.getElementById("loanFooterText").textContent =
        `Exibindo ${total} empréstimos`;

}