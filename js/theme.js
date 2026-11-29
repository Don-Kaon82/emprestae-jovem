
/* =========================================
   EMPRESTAÊ JOVEM
   Controle de tema e interações
========================================= */

// Identifica a página atual.
const currentPage = document.body.dataset.page;

// Elementos do tema.
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

// Elementos do campo de senha.
const passwordInput = document.getElementById("password");
const passwordToggle = document.getElementById("passwordToggle");

// Elementos do formulário.
const loginForm = document.getElementById("loginForm");
const loginFeedback = document.getElementById("loginFeedback");


// =========================================
// CONFIGURAÇÃO DO TEMA
// =========================================

// O login sempre começa no tema claro.
// Nas páginas internas, recuperamos a preferência salva.
if (currentPage === "login") {

    document.documentElement.removeAttribute("data-theme");

} else {

    const savedTheme =
        localStorage.getItem("emprestae-theme") || "light";

    applyTheme(savedTheme);

}


// Configura o botão de tema apenas nas páginas que o possuem.
if (themeToggle && themeIcon) {

    themeToggle.addEventListener("click", () => {

        const currentTheme =
            document.documentElement.dataset.theme || "light";

        const newTheme =
            currentTheme === "dark" ? "light" : "dark";

        applyTheme(newTheme);

        localStorage.setItem("emprestae-theme", newTheme);

    });

}


// Aplica o tema escolhido.
function applyTheme(theme) {

    document.documentElement.dataset.theme = theme;

    if (themeIcon) {

        themeIcon.textContent =
            theme === "dark" ? "☀" : "☾";

    }

    if (themeToggle) {

        themeToggle.setAttribute(
            "aria-label",
            theme === "dark"
                ? "Ativar tema claro"
                : "Ativar tema escuro"
        );

    }

}


// =========================================
// MOSTRAR OU OCULTAR SENHA
// =========================================

if (passwordInput && passwordToggle) {

    passwordToggle.addEventListener("click", () => {

        const passwordIsHidden =
            passwordInput.type === "password";

        passwordInput.type =
            passwordIsHidden ? "text" : "password";

        passwordToggle.textContent =
            passwordIsHidden ? "Ocultar" : "Mostrar";

        passwordToggle.setAttribute(
            "aria-label",
            passwordIsHidden ? "Ocultar senha" : "Mostrar senha"
        );

    });

}


// =========================================
// COMPORTAMENTO TEMPORÁRIO DO LOGIN
// =========================================

if (loginForm && loginFeedback) {

    loginForm.addEventListener("submit", (event) => {

        event.preventDefault();

        loginFeedback.textContent =
            "A autenticação será configurada na próxima etapa.";

    });

}
