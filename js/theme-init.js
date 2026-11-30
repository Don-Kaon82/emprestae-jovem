
/* =========================================
   EMPRESTAÊ JOVEM
   Inicialização antecipada do tema
========================================= */

(() => {

    const paginaLogin =
        document.documentElement.dataset.themePage === "login";

    // A tela de login permanece sempre no tema claro.
    if (paginaLogin) {
        document.documentElement.removeAttribute("data-theme");
        return;
    }

    // Recupera o tema escolhido anteriormente.
    let temaSalvo = "light";

    try {
        temaSalvo = localStorage.getItem("emprestae-theme") || "light";
    } catch (erro) {
        temaSalvo = "light";
    }

    // Aplica o tema antes da renderização visual.
    document.documentElement.setAttribute(
        "data-theme",
        temaSalvo === "dark" ? "dark" : "light"
    );

    // Libera as transições somente depois do carregamento.
    document.addEventListener("DOMContentLoaded", () => {
        document.documentElement.classList.add("theme-ready");
    }, { once: true });

})();