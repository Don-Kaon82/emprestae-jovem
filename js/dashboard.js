
/* =========================================
   EMPRESTAÊ JOVEM
   Dashboard - Gestão
========================================= */

const usuario = {
    nome: "Gestão Escolar",
    perfil: "Gestão"
};

document.addEventListener("DOMContentLoaded", () => {

    const primeiroNome = usuario.nome.split(" ")[0];

    const identificacoes = {
        userName: usuario.nome,
        userRole: usuario.perfil,
        headerUserName: usuario.nome,
        headerUserRole: usuario.perfil,
        welcomeName: primeiroNome
    };

    Object.entries(identificacoes).forEach(([id, valor]) => {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = valor;
        }

    });

});
